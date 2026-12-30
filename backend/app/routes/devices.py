"""Student Device Management Routes."""

from datetime import datetime, timezone
import logging
from bson import ObjectId
from fastapi import APIRouter, HTTPException, status
from pymongo import ReturnDocument

from app.database.connection import db_manager
from app.models.device import Device
from app.routes.exams import (
    IST,
    _ensure_exam_open_for_students,
    normalize_exam_code,
    sync_scheduled_exam_status,
)
from app.schemas.device import (
    DeviceConnectRequest,
    DeviceResponse,
    DeviceStatusUpdateRequest,
)
from app.websocket.manager import ws_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/devices", tags=["Devices"])


def parse_object_id(id_str: str, resource_name: str = "Device") -> ObjectId:
    """Validate and convert string to BSON ObjectId."""
    if not ObjectId.is_valid(id_str):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {resource_name} ID format",
        )
    return ObjectId(id_str)


@router.post(
    "/register",
    response_model=DeviceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register student examination device",
)
async def register_device(payload: DeviceConnectRequest):
    """Register student and device to an existing examination session."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    # 1. Resolve target exam by exam_code or exam_id
    exam_doc = None
    if payload.exam_code:
        clean_code = normalize_exam_code(payload.exam_code)
        exam_doc = await db["exams"].find_one({"exam_code": clean_code}) if clean_code else None
        if not exam_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invalid Exam Code. Please check the code shared by your instructor.",
            )
    elif payload.exam_id:
        exam_oid = parse_object_id(payload.exam_id, resource_name="Exam")
        exam_doc = await db["exams"].find_one({"_id": exam_oid})
        if not exam_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Exam not found. Cannot register device for non-existent exam.",
            )

    exam_doc = await sync_scheduled_exam_status(db, exam_doc)
    _ensure_exam_open_for_students(exam_doc)

    canonical_exam_id = str(exam_doc["_id"])

    # 2. Create or update student device record (idempotent for reconnection; never downgrade completed)
    now = datetime.now(IST)
    questions = exam_doc.get("questions") or []
    total_q = len(questions) if questions else int(exam_doc.get("num_questions") or 0)

    existing_device = await db["devices"].find_one({
        "exam_id": canonical_exam_id,
        "student_identifier": payload.student_identifier.strip(),
    })

    if existing_device:
        existing_completed = existing_device.get("exam_status") == "completed"
        update_fields = {
            "student_name": payload.student_name.strip(),
            "device_name": payload.device_name.strip(),
            "connection_status": "online",
            "last_seen": now,
            "last_activity": now.isoformat(),
        }
        if not existing_completed:
            update_fields["exam_status"] = "writing"
            update_fields["total_questions"] = total_q
            if not existing_device.get("started_at"):
                update_fields["started_at"] = now.isoformat()
            if existing_device.get("answered_count") is None:
                update_fields["answered_count"] = 0

        updated_doc = await db["devices"].find_one_and_update(
            {"_id": existing_device["_id"]},
            {"$set": update_fields},
            return_document=ReturnDocument.AFTER,
        )
        response = DeviceResponse(
            id=str(updated_doc["_id"]),
            student_name=updated_doc["student_name"],
            student_identifier=updated_doc["student_identifier"],
            device_name=updated_doc["device_name"],
            exam_id=updated_doc["exam_id"],
            connection_status=updated_doc["connection_status"],
            last_seen=updated_doc["last_seen"],
            registered_at=updated_doc.get("registered_at", now),
            exam_status=updated_doc.get("exam_status", "writing"),
            answered_count=int(updated_doc.get("answered_count") or 0),
            total_questions=int(updated_doc.get("total_questions") or total_q),
            started_at=updated_doc.get("started_at"),
            completed_at=updated_doc.get("completed_at"),
            score=updated_doc.get("score"),
            percentage=updated_doc.get("percentage"),
            passed=updated_doc.get("passed"),
        )
        logger.info(
            "Student device reconnected: %s (%s) for exam %s (status=%s)",
            response.student_name,
            response.student_identifier,
            response.exam_id,
            response.exam_status,
        )
    else:
        new_device = Device(
            student_name=payload.student_name.strip(),
            student_identifier=payload.student_identifier.strip(),
            device_name=payload.device_name.strip(),
            exam_id=canonical_exam_id,
            connection_status="online",
            last_seen=now,
            registered_at=now,
        )

        mongo_doc = new_device.to_mongo(exclude_none=True)
        mongo_doc.update({
            "exam_status": "writing",
            "started_at": now.isoformat(),
            "last_activity": now.isoformat(),
            "answered_count": 0,
            "total_questions": total_q,
            "completed_at": None,
            "score": None,
            "percentage": None,
            "passed": None,
        })
        insert_result = await db["devices"].insert_one(mongo_doc)
        new_device.id = str(insert_result.inserted_id)

        response = DeviceResponse(
            id=str(new_device.id),
            student_name=new_device.student_name,
            student_identifier=new_device.student_identifier,
            device_name=new_device.device_name,
            exam_id=new_device.exam_id,
            connection_status=new_device.connection_status,
            last_seen=new_device.last_seen,
            registered_at=new_device.registered_at,
            exam_status="writing",
            answered_count=0,
            total_questions=total_q,
            started_at=now,
        )

        logger.info(
            "Student device registered: %s (%s) for exam %s",
            new_device.student_name,
            new_device.student_identifier,
            new_device.exam_id,
        )

    # Real-time WebSocket broadcast to subscribed teachers
    await ws_manager.broadcast_to_exam(
        canonical_exam_id,
        {
            "event": "student_joined",
            "data": response.model_dump(),
            "timestamp": now.isoformat(),
        },
    )

    return response


@router.patch(
    "/{device_id}/status",
    response_model=DeviceResponse,
    status_code=status.HTTP_200_OK,
    summary="Update device connection status",
)
@router.put(
    "/{device_id}/status",
    response_model=DeviceResponse,
    status_code=status.HTTP_200_OK,
    summary="Update device connection status",
)
async def update_device_status(
    device_id: str,
    payload: DeviceStatusUpdateRequest,
):
    """Update device connectivity state to online or offline."""
    db = db_manager.get_database()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable",
        )

    device_oid = parse_object_id(device_id, resource_name="Device")
    now = datetime.now(timezone.utc)

    updated_doc = await db["devices"].find_one_and_update(
        {"_id": device_oid},
        {
            "$set": {
                "connection_status": payload.connection_status,
                "last_seen": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )

    if not updated_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found",
        )

    logger.info("Device %s status updated: %s", device_id, payload.connection_status)

    response = DeviceResponse(
        id=str(updated_doc["_id"]),
        student_name=updated_doc["student_name"],
        student_identifier=updated_doc["student_identifier"],
        device_name=updated_doc["device_name"],
        exam_id=updated_doc["exam_id"],
        connection_status=updated_doc["connection_status"],
        last_seen=updated_doc["last_seen"],
        registered_at=updated_doc.get("registered_at"),
    )

    # Real-time WebSocket broadcast to subscribed teachers
    await ws_manager.broadcast_to_exam(
        updated_doc["exam_id"],
        {
            "event": "device_status_updated",
            "data": response.model_dump(),
            "timestamp": now.isoformat(),
        },
    )

    return response
