"""Examination Management Routes."""

from datetime import datetime, timedelta, timezone
import logging
import random
import re
import secrets
import string
from typing import List, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_teacher
from app.database.connection import db_manager
from app.models.exam import Exam
from app.schemas.exam import (
    ExamCreateRequest,
    ExamProgressRequest,
    ExamResponse,
    ExamStatusUpdateRequest,
    ExamSubmissionRequest,
    GenerateQuestionsRequest,
)
from app.schemas.alert import AlertResponse
from app.schemas.device import DeviceResponse
from app.schemas.event import MonitoringEventResponse
from app.schemas.teacher import TeacherResponse
from app.services.alert_service import alert_service
from app.services.event_service import event_service
from app.services.question_generator import VALID_DIFFICULTIES, generate_questions
from app.pyq_bank import get_syllabus, sample_pyq_questions
from app.websocket.manager import ws_manager
import os
import json
import httpx

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/exams", tags=["Examinations"])
api_router = APIRouter(prefix="/api/exams", tags=["Examinations API"])

VALID_STATUSES = {"scheduled", "active", "completed", "cancelled"}
OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"]


def normalize_exam_code(raw_code: Optional[str]) -> str:
    """Normalize incoming student exam codes to strictly up to 5 uppercase letters."""
    return re.sub(r"[^A-Z]", "", (raw_code or "").strip().upper())[:5]


IST = timezone(timedelta(hours=5, minutes=30))


def _to_ist(dt) -> Optional[datetime]:
    """Normalize a datetime object or ISO-8601 string to timezone-aware IST."""
    if not dt:
        return None
    if isinstance(dt, str):
        cleaned = dt.strip()
        if not cleaned:
            return None
        if cleaned.endswith("Z"):
            cleaned = cleaned[:-1] + "+00:00"
        dt = datetime.fromisoformat(cleaned)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc).astimezone(IST)
    return dt.astimezone(IST)


def _to_utc(dt) -> Optional[datetime]:
    """Normalize a datetime object or ISO-8601 string to timezone-aware UTC datetime."""
    ist_dt = _to_ist(dt)
    return ist_dt.astimezone(timezone.utc) if ist_dt else None


def _format_scheduled_time(dt) -> str:
    """Format scheduled start datetime clearly in IST for student-facing messages."""
    ist_dt = _to_ist(dt)
    return ist_dt.strftime("%b %d, %Y at %I:%M %p IST") if ist_dt else ""


async def sync_scheduled_exam_status(db, exam_doc: dict) -> dict:
    """Auto-activate a scheduled exam once its scheduled_start time has arrived."""
    if not exam_doc:
        return exam_doc
    if exam_doc.get("status") == "scheduled" and exam_doc.get("scheduled_start"):
        sched_dt = _to_ist(exam_doc["scheduled_start"])
        if sched_dt and sched_dt <= datetime.now(IST):
            await db["exams"].update_one(
                {"_id": exam_doc["_id"]},
                {"$set": {"status": "active"}},
            )
            exam_doc["status"] = "active"
    return exam_doc


def _ensure_exam_open_for_students(exam_doc: dict) -> None:
    """Raise 403 Forbidden if a scheduled exam's scheduled_start time is still in the future."""
    if exam_doc and exam_doc.get("status") == "scheduled" and exam_doc.get("scheduled_start"):
        sched_dt = _to_ist(exam_doc["scheduled_start"])
        if sched_dt and sched_dt > datetime.now(IST):
            formatted_time = _format_scheduled_time(sched_dt)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This examination is scheduled to start at {formatted_time}. Please join at the scheduled time.",
            )


def _build_exam_response(exam_obj, exam_id: Optional[str] = None, code: Optional[str] = None) -> ExamResponse:
    """Construct ExamResponse consistently from either an Exam model or Mongo document."""
    if isinstance(exam_obj, dict):
        questions = exam_obj.get("questions") or []
        return ExamResponse(
            id=str(exam_id or exam_obj["_id"]),
            title=exam_obj["title"],
            duration=exam_obj["duration"],
            status=exam_obj["status"],
            teacher_id=exam_obj["teacher_id"],
            exam_code=code if code is not None else exam_obj.get("exam_code"),
            track=exam_obj.get("track"),
            subject=exam_obj.get("subject") or "General Computer Science",
            topic=exam_obj.get("topic"),
            num_questions=exam_obj.get("num_questions") or (len(questions) if questions else 10),
            difficulty_level=exam_obj.get("difficulty_level") or "semester",
            question_count=len(questions),
            scheduled_start=exam_obj.get("scheduled_start"),
            start_time=exam_obj.get("start_time"),
            end_time=exam_obj.get("end_time"),
            created_at=exam_obj.get("created_at"),
        )
    questions = exam_obj.questions or []
    return ExamResponse(
        id=str(exam_id or exam_obj.id),
        title=exam_obj.title,
        duration=exam_obj.duration,
        status=exam_obj.status,
        teacher_id=exam_obj.teacher_id,
        exam_code=code if code is not None else exam_obj.exam_code,
        track=getattr(exam_obj, "track", None),
        subject=exam_obj.subject or "General Computer Science",
        topic=exam_obj.topic,
        num_questions=exam_obj.num_questions or 10,
        difficulty_level=exam_obj.difficulty_level or "semester",
        question_count=len(questions),
        scheduled_start=exam_obj.scheduled_start,
        start_time=exam_obj.start_time,
        end_time=exam_obj.end_time,
        created_at=exam_obj.created_at,
    )


def _sanitize_questions_for_student(questions: list) -> list:
    """Return questions without correct_index or explanation so students cannot inspect answers."""
    sanitized = []
    for idx, q in enumerate(questions or []):
        sanitized.append({
            "index": idx,
            "question": q.get("question", ""),
            "options": list(q.get("options", [])),
        })
    return sanitized


def _compute_submission_metrics(questions: list, answers_raw) -> dict:
    """Compute attempted, correct, wrong, and score percentage safely for dict or list answers."""
    total_questions = len(questions or [])
    normalized_answers: dict = {}

    if isinstance(answers_raw, dict):
        for k, v in answers_raw.items():
            normalized_answers[str(k)] = v
    elif isinstance(answers_raw, list):
        for idx, v in enumerate(answers_raw):
            normalized_answers[str(idx)] = v

    attempted_count = 0
    correct_count = 0

    if total_questions > 0:
        for idx, q in enumerate(questions):
            sel = normalized_answers.get(str(idx))
            if sel is None or sel == "":
                continue
            try:
                sel_idx = int(sel)
            except (TypeError, ValueError):
                # Also match option string if an older client stored option text
                opts = q.get("options") or []
                if str(sel) in opts:
                    sel_idx = opts.index(str(sel))
                else:
                    continue
            if sel_idx < 0:
                continue
            attempted_count += 1
            correct_idx = int(q.get("correct_index", 0))
            if sel_idx == correct_idx:
                correct_count += 1
    else:
        for v in normalized_answers.values():
            if v is not None and str(v).strip() != "":
                attempted_count += 1

    wrong_count = max(0, attempted_count - correct_count)
    score_percentage = round((correct_count / total_questions) * 100, 1) if total_questions > 0 else 0.0
    return {
        "total_questions": total_questions,
        "attempted_count": attempted_count,
        "correct_count": correct_count,
        "wrong_count": wrong_count,
        "score_percentage": score_percentage,
    }


async def generate_unique_exam_code(db) -> str:
    """Generate a unique 5-letter uppercase English exam code (e.g., KTRMP, VTMQX)."""
    for _ in range(200):
        code = "".join(random.choices(string.ascii_uppercase, k=5))
        existing = await db["exams"].find_one({"exam_code": code})
        if not existing:
            return code
    while True:
        code = "".join(secrets.choice(string.ascii_uppercase) for _ in range(5))
        if not await db["exams"].find_one({"exam_code": code}):
            return code


def parse_object_id(id_str: str, resource_name: str = "Exam") -> ObjectId:
    """Validate and convert string to BSON ObjectId."""
    if not ObjectId.is_valid(id_str):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {resource_name} ID format",
        )
    return ObjectId(id_str)


@router.post(
    "",
    response_model=ExamResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new examination",
)
async def create_exam(
    payload: ExamCreateRequest,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Create a new exam associated with the authenticated teacher."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    # Generate unique human-friendly exam code
    exam_code = await generate_unique_exam_code(db)

    normalized_diff = (payload.difficulty_level or "semester").strip().lower()
    if normalized_diff not in VALID_DIFFICULTIES:
        normalized_diff = "semester"

    stored_questions = [q.model_dump() for q in payload.questions] if payload.questions else []

    now_ist = datetime.now(IST)
    sched_start_dt = _to_ist(payload.scheduled_start) if payload.scheduled_start else None
    initial_status = "scheduled" if (sched_start_dt and sched_start_dt > now_ist) else "active"

    # Initialize Exam model
    exam = Exam(
        title=payload.title.strip(),
        duration=payload.duration,
        teacher_id=current_teacher.id,
        status=initial_status,
        exam_code=exam_code,
        track=(payload.track or "").strip().lower() or None,
        subject=(payload.subject or "General Computer Science").strip(),
        topic=payload.topic.strip() if payload.topic and payload.topic.strip() else None,
        num_questions=payload.num_questions or (len(stored_questions) if stored_questions else 10),
        difficulty_level=normalized_diff,
        questions=stored_questions,
        scheduled_start=sched_start_dt,
        start_time=payload.start_time,
        end_time=payload.end_time,
    )

    insert_result = await db["exams"].insert_one(exam.to_mongo(exclude_none=True))
    exam.id = str(insert_result.inserted_id)

    logger.info("Exam created: %s (ID: %s, Code: %s, Teacher: %s)", exam.title, exam.id, exam.exam_code, current_teacher.id)

    return _build_exam_response(exam)


@router.get(
    "/syllabus",
    status_code=status.HTTP_200_OK,
    summary="Get full track -> subject -> topic/unit syllabus tree",
)
@api_router.get(
    "/syllabus",
    status_code=status.HTTP_200_OK,
    summary="Get full track -> subject -> topic/unit syllabus tree",
)
async def get_exam_syllabus():
    """Return available tracks, subjects, and topics/units for exam creation."""
    syllabus = get_syllabus()
    return {
        "tracks": list(syllabus.keys()) + ["custom"],
        "syllabus": syllabus,
        **syllabus,
    }


@router.get(
    "/available",
    status_code=status.HTTP_200_OK,
    summary="List available and scheduled examinations for students (answers stripped)",
)
@api_router.get(
    "/available",
    status_code=status.HTTP_200_OK,
    summary="List available and scheduled examinations for students (answers stripped)",
)
async def list_available_exams_for_students():
    """Return non-cancelled examinations for the Student Dashboard with answer keys stripped."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    cursor = db["exams"].find({"status": {"$in": ["active", "scheduled", "completed"]}}).sort("created_at", -1).limit(50)
    results = []
    async for doc in cursor:
        doc = await sync_scheduled_exam_status(db, doc)
        questions = doc.get("questions") or []
        results.append({
            "id": str(doc["_id"]),
            "exam_id": str(doc["_id"]),
            "exam_code": doc.get("exam_code"),
            "title": doc["title"],
            "track": doc.get("track"),
            "subject": doc.get("subject") or "General",
            "topic": doc.get("topic"),
            "duration": doc.get("duration", 30),
            "question_count": len(questions) if questions else (doc.get("num_questions") or 10),
            "status": doc.get("status", "active"),
            "scheduled_start": doc.get("scheduled_start").isoformat() if hasattr(doc.get("scheduled_start"), "isoformat") else doc.get("scheduled_start"),
            "created_at": doc.get("created_at").isoformat() if hasattr(doc.get("created_at"), "isoformat") else doc.get("created_at"),
        })
    return results


@router.get(
    "/student-results",
    status_code=status.HTTP_200_OK,
    summary="List previous examination results for the current student",
)
@api_router.get(
    "/student-results",
    status_code=status.HTTP_200_OK,
    summary="List previous examination results for the current student",
)
async def list_student_previous_results(
    usn: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
):
    """Return past submissions matching a student's USN or student_id."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    clauses = []
    if usn and usn.strip():
        clauses.append({"usn": usn.strip()})
        clauses.append({"usn": usn.strip().upper()})
    if student_id and student_id.strip():
        clauses.append({"student_id": student_id.strip()})
    if not clauses:
        return []

    cursor = db["exam_submissions"].find({"$or": clauses}).sort("submitted_at", -1).limit(50)
    exam_title_cache: dict = {}
    items = []
    async for doc in cursor:
        ex_id = doc.get("exam_id", "")
        if ex_id not in exam_title_cache:
            if ex_id and ObjectId.is_valid(ex_id):
                ex_doc = await db["exams"].find_one({"_id": ObjectId(ex_id)})
                exam_title_cache[ex_id] = ex_doc.get("title", "Examination") if ex_doc else "Examination"
            else:
                exam_title_cache[ex_id] = "Examination"
        sub_at = doc.get("submitted_at")
        items.append({
            "id": str(doc["_id"]),
            "exam_id": ex_id,
            "exam_title": exam_title_cache[ex_id],
            "student_name": doc.get("student_name", "Candidate"),
            "usn": doc.get("usn", ""),
            "total_questions": int(doc.get("total_questions") or 0),
            "attempted_count": int(doc.get("attempted_count") or 0),
            "correct_count": int(doc.get("correct_count") or 0),
            "score_percentage": float(doc.get("score_percentage") or 0.0),
            "submitted_at": sub_at.isoformat() if hasattr(sub_at, "isoformat") else sub_at,
        })
    return items


async def _fetch_gemini_batch(api_key: str, track_label: str, safe_subject: str, safe_topic: str, batch_count: int) -> list:
    """Request a single batch (<=25) of strict-JSON PYQs from Gemini."""
    topic_clause = f", specifically focusing on '{safe_topic}'" if safe_topic else ""
    prompt = (
        f"Return strictly a JSON array of exactly {batch_count} authentic multiple-choice questions "
        f"for subject '{safe_subject}'{topic_clause}, styled after {track_label} papers. "
        "Each item must be a JSON object with keys: "
        '"question" (string), "options" (array of 4 strings), "correct_index" (integer 0-3), '
        '"tag" (string, e.g. "[GATE CS 2023]" or "[SSC CGL PYQ]"), "explanation" (concise string). '
        "Do not include markdown code fences or extra text."
    )
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={api_key}"
    )
    async with httpx.AsyncClient(timeout=4.0) as client:
        resp = await client.post(
            url,
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.35},
            },
        )
    if resp.status_code != 200:
        return []
    data = resp.json()
    text = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "")
        .strip()
    )
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE).strip()
    parsed = json.loads(text)
    if not isinstance(parsed, list):
        return []
    cleaned = []
    for item in parsed[:batch_count]:
        opts = item.get("options") if isinstance(item, dict) else None
        if (
            isinstance(item, dict)
            and isinstance(item.get("question"), str)
            and isinstance(opts, list)
            and len(opts) == 4
        ):
            c_idx = int(item.get("correct_index", 0))
            cleaned.append({
                "question": item["question"].strip(),
                "options": [str(o).strip() for o in opts],
                "correct_index": c_idx if 0 <= c_idx < 4 else 0,
                "tag": str(item.get("tag") or "[PYQ]"),
                "explanation": str(item.get("explanation") or "").strip(),
            })
    return cleaned


async def _generate_pyq_questions(track: str, subject: str, count: int, topic: Optional[str] = None) -> dict:
    """Fetch GATE/Govt PYQs (batching >25) via Gemini when configured, with exact-count fallback to pyq_bank.py."""
    syllabus = get_syllabus()
    safe_track = (track or "engineering").strip().lower()
    if safe_track not in {"engineering", "govt", "custom"}:
        safe_track = "engineering"
    default_subjects = list(syllabus.get(safe_track, {}).keys())
    safe_subject = (subject or "").strip() or (default_subjects[0] if default_subjects else "General")
    safe_topic = (topic or "").strip()
    if safe_topic.lower().startswith("all topics"):
        safe_topic = ""
    safe_count = max(1, min(50, int(count or 10)))

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_items: list = []
    if api_key:
        track_label = (
            "GATE CS/IT/EC/EE previous year examination"
            if safe_track == "engineering"
            else "Indian Government Competitive Exam (SSC CGL / UPSC Prelims / IBPS PO / RRB NTPC) previous year"
            if safe_track == "govt"
            else "standard university/competitive"
        )
        try:
            if safe_count > 25:
                first_half = await _fetch_gemini_batch(api_key, track_label, safe_subject, safe_topic, 25)
                second_half = await _fetch_gemini_batch(api_key, track_label, safe_subject, safe_topic, safe_count - 25)
                gemini_items = first_half + second_half
            else:
                gemini_items = await _fetch_gemini_batch(api_key, track_label, safe_subject, safe_topic, safe_count)
        except Exception as exc:
            logger.debug("Gemini PYQ generation skipped/fallback: %s", exc)

    seen = set()
    final_questions: list = []
    for item in gemini_items:
        q_text = item["question"].strip()
        if q_text not in seen:
            seen.add(q_text)
            final_questions.append(item)
        if len(final_questions) >= safe_count:
            break

    source = "gemini" if len(final_questions) >= safe_count else ("gemini+pyq_bank" if final_questions else "pyq_bank")

    if len(final_questions) < safe_count:
        fallback_items = sample_pyq_questions(
            safe_track,
            safe_subject,
            count=safe_count,
            topic=safe_topic or None,
        )
        for item in fallback_items:
            if len(final_questions) >= safe_count:
                break
            q_text = item["question"].strip()
            if q_text not in seen:
                seen.add(q_text)
                final_questions.append(item)

    return {
        "track": safe_track,
        "subject": safe_subject,
        "topic": topic or "",
        "count": len(final_questions),
        "source": source,
        "questions": final_questions[:safe_count],
    }


@router.post(
    "/generate-questions",
    status_code=status.HTTP_200_OK,
    summary="Generate GATE/Govt PYQs or researched MCQs for an examination",
)
@api_router.post(
    "/generate-questions",
    status_code=status.HTTP_200_OK,
    summary="Generate GATE/Govt PYQs or researched MCQs for an examination",
)
async def generate_exam_questions(
    payload: GenerateQuestionsRequest,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Fetch authentic GATE/Govt PYQs (1..50, with optional Gemini batching) or legacy topic MCQs."""
    if payload.track:
        target_count = payload.count or payload.num_questions or 10
        return await _generate_pyq_questions(
            track=payload.track,
            subject=payload.subject,
            count=target_count,
            topic=payload.topic,
        )

    subject_text = (payload.subject or "").strip()
    if len(subject_text) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Subject must be at least 2 characters long.",
        )

    return await generate_questions(
        subject=subject_text,
        topic=payload.topic,
        num_questions=payload.count or payload.num_questions,
        difficulty_level=payload.difficulty_level,
    )


@router.get(
    "",
    response_model=List[ExamResponse],
    status_code=status.HTTP_200_OK,
    summary="List all examinations created by the authenticated teacher",
)
async def list_exams(
    skip: int = Query(0, ge=0, description="Records to skip for pagination"),
    limit: int = Query(100, ge=1, le=500, description="Maximum records to return"),
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Retrieve all exams belonging to the authenticated teacher with pagination."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    cursor = db["exams"].find({"teacher_id": current_teacher.id}).sort("created_at", -1).skip(skip).limit(limit)
    exams = []
    async for doc in cursor:
        doc = await sync_scheduled_exam_status(db, doc)
        code = doc.get("exam_code")
        if not code:
            code = await generate_unique_exam_code(db)
            await db["exams"].update_one({"_id": doc["_id"]}, {"$set": {"exam_code": code}})

        exams.append(_build_exam_response(doc, code=code))

    return exams


@router.get(
    "/code/{exam_code}",
    status_code=status.HTTP_200_OK,
    summary="Look up exam details by student exam code",
)
@api_router.get(
    "/code/{exam_code}",
    status_code=status.HTTP_200_OK,
    summary="Look up exam details by student exam code",
)
async def get_exam_by_code(exam_code: str):
    """Public endpoint to verify and retrieve exam info by exam_code (answers stripped)."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    code = normalize_exam_code(exam_code)
    doc = await db["exams"].find_one({"exam_code": code}) if code else None
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid Exam Code. Please check the code provided by your instructor.",
        )

    doc = await sync_scheduled_exam_status(db, doc)
    _ensure_exam_open_for_students(doc)

    return {
        "exam_id": str(doc["_id"]),
        "exam_code": doc.get("exam_code", code),
        "title": doc["title"],
        "subject": doc.get("subject") or "General Computer Science",
        "topic": doc.get("topic"),
        "difficulty_level": doc.get("difficulty_level") or "semester",
        "num_questions": doc.get("num_questions") or len(doc.get("questions") or []),
        "status": doc.get("status", "active"),
        "scheduled_start": doc.get("scheduled_start"),
        "duration": doc.get("duration", 60),
        "questions": _sanitize_questions_for_student(doc.get("questions") or []),
    }


@router.get(
    "/{exam_id}/paper",
    status_code=status.HTTP_200_OK,
    summary="Fetch student-safe exam paper without answer key",
)
@api_router.get(
    "/{exam_id}/paper",
    status_code=status.HTTP_200_OK,
    summary="Fetch student-safe exam paper without answer key",
)
async def get_student_exam_paper(exam_id: str):
    """Return examination questions for examinees with correct_index and explanation removed."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    exam_doc = await sync_scheduled_exam_status(db, exam_doc)
    _ensure_exam_open_for_students(exam_doc)

    questions = exam_doc.get("questions") or []
    return {
        "exam_id": str(exam_doc["_id"]),
        "exam_code": exam_doc.get("exam_code"),
        "title": exam_doc["title"],
        "subject": exam_doc.get("subject") or "General Computer Science",
        "topic": exam_doc.get("topic"),
        "difficulty_level": exam_doc.get("difficulty_level") or "semester",
        "duration": exam_doc.get("duration", 60),
        "status": exam_doc.get("status", "active"),
        "scheduled_start": exam_doc.get("scheduled_start"),
        "questions": _sanitize_questions_for_student(questions),
    }


@router.get(
    "/{exam_id}/answer-key",
    status_code=status.HTTP_200_OK,
    summary="Get complete question paper, answer key, and explanations (Teacher only)",
)
@api_router.get(
    "/{exam_id}/answer-key",
    status_code=status.HTTP_200_OK,
    summary="Get complete question paper, answer key, and explanations (Teacher only)",
)
async def get_exam_answer_key(
    exam_id: str,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Return complete questions, correct answers (A/B/C/D + text), and explanations for the owning teacher."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    if exam_doc["teacher_id"] != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this exam's answer key",
        )

    raw_questions = exam_doc.get("questions") or []
    formatted_questions = []
    for idx, q in enumerate(raw_questions):
        opts = list(q.get("options", []))
        c_idx = int(q.get("correct_index", 0)) if opts else 0
        if c_idx < 0 or c_idx >= len(opts):
            c_idx = 0
        formatted_questions.append({
            "number": idx + 1,
            "question": q.get("question", ""),
            "options": opts,
            "correct_index": c_idx,
            "correct_letter": OPTION_LETTERS[c_idx] if c_idx < len(OPTION_LETTERS) else "A",
            "correct_answer": opts[c_idx] if opts else "",
            "explanation": q.get("explanation", ""),
        })

    return {
        "exam_id": str(exam_doc["_id"]),
        "title": exam_doc["title"],
        "subject": exam_doc.get("subject") or "General Computer Science",
        "topic": exam_doc.get("topic"),
        "difficulty_level": exam_doc.get("difficulty_level") or "intermediate",
        "exam_code": exam_doc.get("exam_code"),
        "duration": exam_doc.get("duration", 60),
        "total_questions": len(formatted_questions),
        "questions": formatted_questions,
    }


@router.post(
    "/{exam_id}/submit",
    status_code=status.HTTP_200_OK,
    summary="Submit student examination answers and compute score summary",
)
@api_router.post(
    "/{exam_id}/submit",
    status_code=status.HTTP_200_OK,
    summary="Submit student examination answers and compute score summary",
)
async def submit_exam_answers(exam_id: str, payload: ExamSubmissionRequest):
    """Record student's submitted answers and persist attempted/correct counts."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    # Resolve student_name & USN from registered device when available
    student_name = (payload.student_name or "").strip()
    usn = (payload.usn or "").strip()
    canonical_student_id = (payload.student_id or "").strip()

    device_doc = None
    if canonical_student_id or usn:
        or_clauses = []
        if canonical_student_id and ObjectId.is_valid(canonical_student_id):
            or_clauses.append({"_id": ObjectId(canonical_student_id)})
        if canonical_student_id:
            or_clauses.append({"student_identifier": canonical_student_id})
        if usn:
            or_clauses.append({"student_identifier": usn})
        if or_clauses:
            device_doc = await db["devices"].find_one({"exam_id": exam_id, "$or": or_clauses})

    if device_doc:
        canonical_student_id = str(device_doc["_id"])
        student_name = student_name or device_doc.get("student_name", "Candidate")
        usn = usn or device_doc.get("student_identifier", "")

    student_name = student_name or "Candidate"
    usn = usn or canonical_student_id or "Unknown"

    questions = exam_doc.get("questions") or []
    total_q_fallback = len(questions) if questions else int(exam_doc.get("num_questions") or 0)
    existing_filter = {"exam_id": exam_id, "usn": usn}
    existing = await db["exam_submissions"].find_one(existing_filter)

    # Idempotent return if already completed — never reset scores or create duplicate records
    if existing and (existing.get("exam_status") == "completed" or (device_doc and device_doc.get("exam_status") == "completed")):
        sub_at = _to_ist(existing.get("completed_at") or existing.get("submitted_at"))
        st_at = _to_ist(existing.get("started_at") or (device_doc.get("started_at") if device_doc else None))
        total_q = int(existing.get("total_questions") if existing.get("total_questions") is not None else total_q_fallback)
        answered = int(existing.get("answered_count") if existing.get("answered_count") is not None else existing.get("attempted_count") or 0)
        correct = int(existing.get("correct_count") or 0)
        wrong = int(existing.get("wrong_count", max(0, answered - correct)))
        pct = float(existing.get("percentage") if existing.get("percentage") is not None else existing.get("score_percentage") or 0.0)
        passed = bool(existing.get("passed") if existing.get("passed") is not None else pct >= 40.0)
        time_taken = int(existing.get("time_taken_seconds") or (max(0, int((sub_at - st_at).total_seconds())) if sub_at and st_at else 0))
        return {
            "id": str(existing["_id"]),
            "exam_id": exam_id,
            "exam_title": exam_doc.get("title", "Examination"),
            "subject": exam_doc.get("subject") or "General",
            "exam_code": exam_doc.get("exam_code"),
            "student_name": existing.get("student_name") or student_name,
            "usn": usn,
            "exam_status": "completed",
            "total_questions": total_q,
            "attempted_count": answered,
            "answered_count": answered,
            "unanswered_count": max(0, total_q - answered),
            "correct_count": correct,
            "score": correct,
            "wrong_count": wrong,
            "score_percentage": pct,
            "percentage": pct,
            "passed": passed,
            "started_at": st_at.isoformat() if st_at else None,
            "completed_at": sub_at.isoformat() if sub_at else None,
            "submitted_at": sub_at.isoformat() if sub_at else None,
            "time_taken_seconds": time_taken,
            "already_submitted": True,
        }

    metrics = _compute_submission_metrics(questions, payload.answers)
    now_ist = datetime.now(IST)
    started_at_dt = _to_ist(device_doc.get("started_at") or device_doc.get("registered_at")) if device_doc else None
    time_taken_seconds = max(0, int((now_ist - started_at_dt).total_seconds())) if started_at_dt else 0
    total_q = metrics["total_questions"]
    answered = metrics["attempted_count"]
    correct = metrics["correct_count"]
    wrong = metrics["wrong_count"]
    pct = metrics["score_percentage"]
    passed = pct >= 40.0

    submission_doc = {
        "exam_id": exam_id,
        "student_id": canonical_student_id or usn,
        "student_name": student_name,
        "usn": usn,
        "answers": payload.answers,
        "exam_status": "completed",
        "total_questions": total_q,
        "attempted_count": answered,
        "answered_count": answered,
        "unanswered_count": max(0, total_q - answered),
        "correct_count": correct,
        "score": correct,
        "wrong_count": wrong,
        "score_percentage": pct,
        "percentage": pct,
        "passed": passed,
        "started_at": started_at_dt.isoformat() if started_at_dt else None,
        "completed_at": now_ist.isoformat(),
        "submitted_at": now_ist,
        "time_taken_seconds": time_taken_seconds,
    }

    if existing:
        await db["exam_submissions"].update_one({"_id": existing["_id"]}, {"$set": submission_doc})
        submission_id = str(existing["_id"])
    else:
        ins = await db["exam_submissions"].insert_one(submission_doc)
        submission_id = str(ins.inserted_id)

    # Mark device session as completed so teachers immediately see "Completed"
    if device_doc:
        await db["devices"].update_one(
            {"_id": device_doc["_id"]},
            {
                "$set": {
                    "exam_status": "completed",
                    "answered_count": answered,
                    "total_questions": total_q,
                    "completed_at": now_ist.isoformat(),
                    "last_activity": now_ist.isoformat(),
                    "last_seen": now_ist,
                    "score": correct,
                    "percentage": pct,
                    "passed": passed,
                }
            },
        )

    await ws_manager.broadcast_to_exam(
        exam_id,
        {
            "type": "exam_completed",
            "event": "exam_completed",
            "data": {
                "student_id": canonical_student_id or usn,
                "usn": usn,
                "student_name": student_name,
                "exam_status": "completed",
                "answered_count": answered,
                "total_questions": total_q,
                "score": correct,
                "percentage": pct,
                "passed": passed,
                "completed_at": now_ist.isoformat(),
            },
            "timestamp": now_ist.isoformat(),
        },
    )

    return {
        "id": submission_id,
        "exam_id": exam_id,
        "exam_title": exam_doc.get("title", "Examination"),
        "subject": exam_doc.get("subject") or "General",
        "exam_code": exam_doc.get("exam_code"),
        "student_name": student_name,
        "usn": usn,
        "exam_status": "completed",
        "total_questions": total_q,
        "attempted_count": answered,
        "answered_count": answered,
        "unanswered_count": max(0, total_q - answered),
        "correct_count": correct,
        "score": correct,
        "wrong_count": wrong,
        "score_percentage": pct,
        "percentage": pct,
        "passed": passed,
        "started_at": started_at_dt.isoformat() if started_at_dt else None,
        "completed_at": now_ist.isoformat(),
        "submitted_at": now_ist.isoformat(),
        "time_taken_seconds": time_taken_seconds,
        "already_submitted": False,
    }


@router.post(
    "/{exam_id}/progress",
    status_code=status.HTTP_200_OK,
    summary="Update live student answer progress during an active exam",
)
@api_router.post(
    "/{exam_id}/progress",
    status_code=status.HTTP_200_OK,
    summary="Update live student answer progress during an active exam",
)
async def update_exam_progress(exam_id: str, payload: ExamProgressRequest):
    """Sync answered_count and last_activity (IST) without overwriting completed sessions."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")

    or_clauses = []
    if payload.student_id and ObjectId.is_valid(payload.student_id):
        or_clauses.append({"_id": ObjectId(payload.student_id)})
    if payload.student_id:
        or_clauses.append({"student_identifier": payload.student_id})
    if payload.usn:
        or_clauses.append({"student_identifier": payload.usn.strip()})

    device_doc = await db["devices"].find_one({"exam_id": exam_id, "$or": or_clauses}) if or_clauses else None
    if not device_doc:
        return {"updated": False, "exam_status": "not_started"}

    if device_doc.get("exam_status") == "completed":
        return {"updated": False, "exam_status": "completed"}

    now_ist = datetime.now(IST)
    questions = exam_doc.get("questions") or []
    total_q = len(questions) if questions else int(exam_doc.get("num_questions") or 0)
    answered = max(0, min(total_q if total_q > 0 else payload.answered_count, payload.answered_count))

    await db["devices"].update_one(
        {"_id": device_doc["_id"]},
        {
            "$set": {
                "exam_status": "writing",
                "answered_count": answered,
                "total_questions": total_q,
                "current_question": payload.current_question,
                "last_activity": now_ist.isoformat(),
                "last_seen": now_ist,
                "connection_status": "online",
            }
        },
    )

    await ws_manager.broadcast_to_exam(
        exam_id,
        {
            "type": "exam_progress",
            "event": "exam_progress",
            "data": {
                "student_id": str(device_doc["_id"]),
                "usn": device_doc.get("student_identifier", ""),
                "exam_status": "writing",
                "answered_count": answered,
                "total_questions": total_q,
                "current_question": payload.current_question,
                "last_activity": now_ist.isoformat(),
            },
            "timestamp": now_ist.isoformat(),
        },
    )

    return {
        "updated": True,
        "exam_status": "writing",
        "answered_count": answered,
        "total_questions": total_q,
        "last_activity": now_ist.isoformat(),
    }


@router.get(
    "/{exam_id}/results",
    status_code=status.HTTP_200_OK,
    summary="Get examination results with attempted and correct counts (Teacher only)",
)
@api_router.get(
    "/{exam_id}/results",
    status_code=status.HTTP_200_OK,
    summary="Get examination results with attempted and correct counts (Teacher only)",
)
async def get_exam_results(
    exam_id: str,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Return student submission scores, attempted counts, and correct counts for an exam."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    if exam_doc["teacher_id"] != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to results for this exam",
        )

    questions = exam_doc.get("questions") or []
    device_lookup = {}
    async for dev in db["devices"].find({"exam_id": exam_id}):
        device_lookup[str(dev["_id"])] = dev
        if dev.get("student_identifier"):
            device_lookup[dev["student_identifier"]] = dev

    results = []
    cursor = db["exam_submissions"].find({"exam_id": exam_id}).sort("submitted_at", -1)
    async for doc in cursor:
        # Compute on the fly for backward compatibility if older submissions only stored answers
        if "attempted_count" in doc and "correct_count" in doc and doc.get("total_questions") is not None:
            total_q = int(doc["total_questions"])
            attempted = int(doc["attempted_count"])
            correct = int(doc["correct_count"])
            wrong = int(doc.get("wrong_count", max(0, attempted - correct)))
            score_pct = float(doc.get("score_percentage", round((correct / total_q) * 100, 1) if total_q > 0 else 0.0))
        else:
            computed = _compute_submission_metrics(questions, doc.get("answers", {}))
            total_q = computed["total_questions"]
            attempted = computed["attempted_count"]
            correct = computed["correct_count"]
            wrong = computed["wrong_count"]
            score_pct = computed["score_percentage"]

        matched_dev = device_lookup.get(doc.get("student_id")) or device_lookup.get(doc.get("usn"))
        student_name = doc.get("student_name") or (matched_dev.get("student_name") if matched_dev else "Candidate")
        usn = doc.get("usn") or (matched_dev.get("student_identifier") if matched_dev else doc.get("student_id", "N/A"))

        submitted_at = doc.get("submitted_at")
        results.append({
            "id": str(doc["_id"]),
            "student_id": doc.get("student_id", ""),
            "student_name": student_name,
            "usn": usn,
            "total_questions": total_q,
            "attempted_count": attempted,
            "correct_count": correct,
            "wrong_count": wrong,
            "score_percentage": score_pct,
            "submitted_at": submitted_at.isoformat() if hasattr(submitted_at, "isoformat") else submitted_at,
        })

    avg_score = round(sum(r["score_percentage"] for r in results) / len(results), 1) if results else 0.0
    return {
        "exam_id": exam_id,
        "title": exam_doc["title"],
        "subject": exam_doc.get("subject") or "General Computer Science",
        "topic": exam_doc.get("topic"),
        "total_questions": len(questions),
        "total_students": len(results),
        "average_score": avg_score,
        "results": results,
    }


@router.get(
    "/{exam_id}",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Get single exam details",
)
async def get_exam(
    exam_id: str,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Retrieve a specific examination by ID. Enforces ownership check."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})

    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    # Check that exam belongs to the authenticated teacher
    owner_id = exam_doc.get("teacher_id") or exam_doc.get("created_by")
    if owner_id and owner_id != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this exam",
        )

    exam_doc = await sync_scheduled_exam_status(db, exam_doc)
    code = exam_doc.get("exam_code")
    if not code:
        code = await generate_unique_exam_code(db)
        await db["exams"].update_one({"_id": exam_doc["_id"]}, {"$set": {"exam_code": code}})

    return _build_exam_response(exam_doc, code=code)


@router.post(
    "/{exam_id}/start",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Start a scheduled examination immediately",
)
@router.patch(
    "/{exam_id}/start",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Start a scheduled examination immediately",
)
@api_router.post(
    "/{exam_id}/start",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Start a scheduled examination immediately",
)
@api_router.patch(
    "/{exam_id}/start",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Start a scheduled examination immediately",
)
async def start_exam(
    exam_id: str,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Immediately transition a scheduled examination to active status."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    owner_id = exam_doc.get("teacher_id") or exam_doc.get("created_by")
    if owner_id and owner_id != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to modify this exam",
        )

    await db["exams"].update_one(
        {"_id": oid},
        {"$set": {"status": "active"}},
    )
    exam_doc["status"] = "active"

    logger.info("Exam started immediately: %s (Teacher: %s)", exam_id, current_teacher.id)

    await ws_manager.broadcast_to_exam(
        exam_id,
        {
            "event": "exam_status_updated",
            "data": {
                "id": str(exam_doc["_id"]),
                "title": exam_doc["title"],
                "status": "active",
            },
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )

    return _build_exam_response(exam_doc)


@router.delete(
    "/{exam_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete an examination and its associated records",
)
@api_router.delete(
    "/{exam_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete an examination and its associated records",
)
async def delete_exam(
    exam_id: str,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Delete an exam owned by the teacher along with submissions, devices, events, and alerts."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})
    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    owner_id = exam_doc.get("teacher_id") or exam_doc.get("created_by")
    if owner_id and owner_id != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to delete this exam",
        )

    await db["exams"].delete_one({"_id": oid})
    await db["exam_submissions"].delete_many({"exam_id": exam_id})
    await db["devices"].delete_many({"exam_id": exam_id})
    await db["events"].delete_many({"exam_id": exam_id})
    await db["alerts"].delete_many({"exam_id": exam_id})

    logger.info("Exam and associated records deleted: %s (Teacher: %s)", exam_id, current_teacher.id)

    return {"status": "deleted", "exam_id": exam_id}



@router.patch(
    "/{exam_id}/status",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Update examination status",
)
@router.put(
    "/{exam_id}/status",
    response_model=ExamResponse,
    status_code=status.HTTP_200_OK,
    summary="Update examination status",
)
async def update_exam_status(
    exam_id: str,
    payload: ExamStatusUpdateRequest,
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Update status for an exam owned by the teacher (scheduled, active, completed, cancelled)."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    normalized_status = payload.status.strip().lower()
    if normalized_status not in VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{payload.status}'. Allowed options: {', '.join(sorted(VALID_STATUSES))}",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})

    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    if exam_doc["teacher_id"] != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to modify this exam",
        )

    # Perform status update
    await db["exams"].update_one(
        {"_id": oid},
        {"$set": {"status": normalized_status}},
    )

    exam_doc["status"] = normalized_status

    logger.info("Exam status updated: %s -> %s", exam_id, normalized_status)

    # Real-time WebSocket broadcast to subscribed teachers
    await ws_manager.broadcast_to_exam(
        exam_id,
        {
            "event": "exam_status_updated",
            "data": {
                "id": str(exam_doc["_id"]),
                "title": exam_doc["title"],
                "status": normalized_status,
            },
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )

    return _build_exam_response(exam_doc)



@router.get(
    "/{exam_id}/students",
    response_model=List[DeviceResponse],
    status_code=status.HTTP_200_OK,
    summary="List all students registered for an exam",
)
async def list_exam_students(
    exam_id: str,
    skip: int = Query(0, ge=0, description="Records to skip for pagination"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum records to return"),
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Retrieve all students and devices registered for an examination owned by the teacher with pagination."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    oid = parse_object_id(exam_id)
    exam_doc = await db["exams"].find_one({"_id": oid})

    if not exam_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exam not found",
        )

    if exam_doc["teacher_id"] != current_teacher.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to view students for this exam",
        )

    questions = exam_doc.get("questions") or []
    exam_total_q = len(questions) if questions else int(exam_doc.get("num_questions") or 0)

    submissions_map = {}
    async for sub in db["exam_submissions"].find({"exam_id": exam_id}):
        if sub.get("usn"):
            submissions_map[sub["usn"]] = sub
        if sub.get("student_id"):
            submissions_map[sub["student_id"]] = sub

    cursor = db["devices"].find({"exam_id": exam_id}).sort("registered_at", 1).skip(skip).limit(limit)
    students = []
    async for doc in cursor:
        doc_id = str(doc["_id"])
        usn = doc.get("student_identifier", "")
        sub = submissions_map.get(usn) or submissions_map.get(doc_id)

        if sub or doc.get("exam_status") == "completed":
            exam_status = "completed"
            answered = int(
                (sub.get("answered_count") if sub and sub.get("answered_count") is not None else None)
                or (sub.get("attempted_count") if sub else None)
                or doc.get("answered_count")
                or 0
            )
            total_q = int((sub.get("total_questions") if sub and sub.get("total_questions") is not None else None) or doc.get("total_questions") or exam_total_q)
            score = sub.get("correct_count") if sub else doc.get("score")
            pct = (
                float(sub.get("percentage") if sub.get("percentage") is not None else sub.get("score_percentage") or 0.0)
                if sub
                else doc.get("percentage")
            )
            passed = bool(pct >= 40.0) if pct is not None else doc.get("passed")
            completed_at = (sub.get("completed_at") or sub.get("submitted_at")) if sub else doc.get("completed_at")
        else:
            exam_status = doc.get("exam_status") or "writing"
            answered = int(doc.get("answered_count") or 0)
            total_q = int(doc.get("total_questions") or exam_total_q)
            score = None
            pct = None
            passed = None
            completed_at = None

        students.append(
            DeviceResponse(
                id=doc_id,
                student_name=doc["student_name"],
                student_identifier=usn,
                device_name=doc["device_name"],
                exam_id=doc["exam_id"],
                connection_status=doc["connection_status"],
                last_seen=doc["last_seen"],
                registered_at=doc.get("registered_at"),
                exam_status=exam_status,
                answered_count=answered,
                total_questions=total_q,
                started_at=doc.get("started_at") or doc.get("registered_at"),
                completed_at=completed_at,
                score=score,
                percentage=pct,
                passed=passed,
            )
        )

    return students


@router.get(
    "/{exam_id}/events",
    response_model=List[MonitoringEventResponse],
    status_code=status.HTTP_200_OK,
    summary="List all telemetry events for an exam",
)
async def list_exam_events(
    exam_id: str,
    skip: int = Query(0, ge=0, description="Records to skip for pagination"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum records to return"),
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Retrieve all monitoring audit events for an examination owned by the teacher with pagination."""
    events = await event_service.get_exam_events(exam_id=exam_id, teacher_id=current_teacher.id, skip=skip, limit=limit)

    return [
        MonitoringEventResponse(
            id=str(doc["_id"]),
            student_id=doc["student_id"],
            exam_id=doc["exam_id"],
            event_type=doc["event_type"],
            application_name=doc.get("application_name"),
            description=doc["description"],
            timestamp=doc["timestamp"],
        )
        for doc in events
    ]


@router.get(
    "/{exam_id}/alerts",
    response_model=List[AlertResponse],
    status_code=status.HTTP_200_OK,
    summary="List all security alerts for an exam",
)
async def list_exam_alerts(
    exam_id: str,
    status_filter: Optional[str] = None,
    severity: Optional[str] = None,
    skip: int = Query(0, ge=0, description="Records to skip for pagination"),
    limit: int = Query(200, ge=1, le=1000, description="Maximum records to return"),
    current_teacher: TeacherResponse = Depends(get_current_teacher),
):
    """Retrieve all infraction alerts for an examination owned by the teacher with pagination."""
    alerts = await alert_service.get_teacher_alerts(
        teacher_id=current_teacher.id,
        exam_id=exam_id,
        alert_status=status_filter,
        severity=severity,
        skip=skip,
        limit=limit,
    )

    return [
        AlertResponse(
            id=str(doc["_id"]),
            student_id=doc["student_id"],
            exam_id=doc["exam_id"],
            alert_type=doc["alert_type"],
            message=doc["message"],
            severity=doc["severity"],
            status=doc["status"],
            timestamp=doc["timestamp"],
        )
        for doc in alerts
    ]
