import api from './api';

export const examService = {
  async listExams(skip = 0, limit = 100) {
    return api.get(`/exams?skip=${skip}&limit=${limit}`);
  },

  async listAvailableExams() {
    return api.get('/api/exams/available');
  },

  async listStudentResults({ usn, studentId } = {}) {
    const params = new URLSearchParams();
    if (usn) params.set('usn', usn);
    if (studentId) params.set('student_id', studentId);
    const qs = params.toString();
    return api.get(`/api/exams/student-results${qs ? `?${qs}` : ''}`);
  },

  async createExam(examData) {
    return api.post('/exams', examData);
  },

  async getSyllabus() {
    return api.get('/api/exams/syllabus');
  },

  async generateQuestions({ track, subject, count, topic, num_questions, difficulty_level }) {
    const resolvedCount = Math.max(1, Math.min(50, Number(count ?? num_questions) || 10));
    return api.post('/api/exams/generate-questions', {
      track: track || undefined,
      subject: subject || '',
      topic: topic || undefined,
      count: resolvedCount,
      num_questions: resolvedCount,
      difficulty_level: difficulty_level || 'semester',
    });
  },

  async getExam(examId) {
    return api.get(`/exams/${examId}`);
  },

  async getAnswerKey(examId) {
    return api.get(`/api/exams/${examId}/answer-key`);
  },

  async getExamPaper(examId) {
    return api.get(`/api/exams/${examId}/paper`);
  },

  async submitExam(examId, submissionData) {
    return api.post(`/api/exams/${examId}/submit`, submissionData);
  },

  async updateProgress(examId, progressData) {
    return api.post(`/api/exams/${examId}/progress`, progressData);
  },

  async getExamResults(examId) {
    return api.get(`/api/exams/${examId}/results`);
  },

  async updateExamStatus(examId, status) {
    return api.patch(`/exams/${examId}/status`, { status });
  },

  async startExam(examId) {
    return api.post(`/api/exams/${examId}/start`, {});
  },

  async deleteExam(examId) {
    return api.delete(`/api/exams/${examId}`);
  },

  async listExamStudents(examId, skip = 0, limit = 200) {
    return api.get(`/exams/${examId}/students?skip=${skip}&limit=${limit}`);
  },

  async listExamEvents(examId, skip = 0, limit = 200) {
    return api.get(`/exams/${examId}/events?skip=${skip}&limit=${limit}`);
  },

  async listExamAlerts(examId, statusFilter = null, severity = null, skip = 0, limit = 200) {
    let query = `/exams/${examId}/alerts?skip=${skip}&limit=${limit}`;
    if (statusFilter) query += `&status_filter=${encodeURIComponent(statusFilter)}`;
    if (severity) query += `&severity=${encodeURIComponent(severity)}`;
    return api.get(query);
  },
};

export default examService;
