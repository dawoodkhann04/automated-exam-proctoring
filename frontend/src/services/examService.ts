import { ApiError, apiRequest } from "@/lib/apiClient"
import type { ExamAttempt, ExamSession, StudentExam } from "@/types"

/**
 * Exam service for the STUDENT portal — talks to the real backend (/api/student/...).
 *
 * The server decides everything that matters: who may join, when the exam is
 * open, the timer, the marks. The browser never receives the answer key.
 * Function names are the same as the old mock, so no page had to change.
 */

/** Turns "not found" into null, so pages can show their own "not found" screen. */
async function orNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** Every exam this student has asked to join, with access and attempt status. */
const getMyExams = () => apiRequest<StudentExam[]>("/student/exams")

const byTime = (field: "startTime" | "endTime") => (a: StudentExam, b: StudentExam) =>
  new Date(a[field]).getTime() - new Date(b[field]).getTime()

/** Exams the student is approved for, open right now and not yet submitted (closing soonest first). */
async function getAvailableExams(): Promise<StudentExam[]> {
  return (await getMyExams())
    .filter((exam) => exam.accessStatus === "approved" && exam.status === "live" && exam.attemptState !== "submitted")
    .sort(byTime("endTime"))
}

/** Exams scheduled for the future (approved or still awaiting approval). */
async function getUpcomingExams(): Promise<StudentExam[]> {
  return (await getMyExams())
    .filter((exam) => exam.status === "scheduled" && exam.accessStatus !== "rejected")
    .sort(byTime("startTime"))
}

/** Join requests the examiner has not answered yet. */
async function getPendingRequests(): Promise<StudentExam[]> {
  return (await getMyExams()).filter((exam) => exam.accessStatus === "awaiting_approval")
}

/** One exam by id (only if the student has requested it). */
function getExamById(examId: string): Promise<StudentExam | null> {
  return orNull(apiRequest<StudentExam>(`/student/exams/${examId}`))
}

/** Enter Exam ID → Request to join. The examiner then accepts or rejects it. */
function requestToJoin(code: string): Promise<StudentExam> {
  return apiRequest<StudentExam>("/student/join-requests", { method: "POST", body: { code } })
}

/** Start the exam, or RESUME it after a refresh (the server keeps the end time). */
function startAttempt(examId: string): Promise<ExamSession> {
  return apiRequest<ExamSession>(`/student/exams/${examId}/attempt`, { method: "POST" })
}

/** Save (or clear, with optionId = null) the answer to one question. */
function saveAnswer(attemptId: string, questionId: string, optionId: string | null): Promise<void> {
  return apiRequest(`/student/attempts/${attemptId}/answers/${questionId}`, { method: "PUT", body: { optionId } })
}

/** Mark / unmark a question "for review". */
function setFlag(attemptId: string, questionId: string, flagged: boolean): Promise<void> {
  return apiRequest(`/student/attempts/${attemptId}/flags/${questionId}`, { method: "PUT", body: { flagged } })
}

/** Submit the attempt. `auto` = true when the timer ran out. The server marks it. */
function submitAttempt(attemptId: string, auto: boolean): Promise<ExamAttempt> {
  return apiRequest<ExamAttempt>(`/student/attempts/${attemptId}/submit`, { method: "POST", body: { auto } })
}

/** All of the student's finished attempts, newest first (marks hidden until released). */
function getAttempts(): Promise<ExamAttempt[]> {
  return apiRequest<ExamAttempt[]>("/student/attempts")
}

function getAttemptById(attemptId: string): Promise<ExamAttempt | null> {
  return orNull(apiRequest<ExamAttempt>(`/student/attempts/${attemptId}`))
}

export const examService = {
  getAvailableExams,
  getUpcomingExams,
  getPendingRequests,
  getExamById,
  requestToJoin,
  startAttempt,
  saveAnswer,
  setFlag,
  submitAttempt,
  getAttempts,
  getAttemptById,
}
