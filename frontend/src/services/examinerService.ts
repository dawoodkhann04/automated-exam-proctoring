import { examPassingMarks, examStatus, examTotalMarks, generateExamCode, isExamEditable } from "@/lib/exams"
import { getMockCurrentUser } from "@/mocks/currentUser"
import { loadDb, updateDb, type MockDb } from "@/mocks/mockDb"
import type { ExamDetailsValues, QuestionValues } from "@/schemas/exam"
import type {
  ExamAttempt,
  ExaminerExamView,
  ExaminerQuestion,
  JoinRequestStatus,
  JoinRequestView,
  ManagedExam,
} from "@/types"

/**
 * ⚠️ MOCK service for the EXAMINER portal.
 *
 * Works on the same pretend database as the student portal. Every function
 * only touches exams owned by the logged-in examiner — the real backend will
 * enforce the same rule using the JWT (roadmap Phase 3).
 */

function fakeNetworkDelay(ms = 400) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const sameEmail = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function myExams(db: MockDb): ManagedExam[] {
  const user = getMockCurrentUser()
  return db.exams.filter((exam) => sameEmail(exam.examinerEmail, user.email))
}

/** Find one of MY exams, or throw (never let an examiner touch someone else's exam). */
function requireMyExam(db: MockDb, examId: string): ManagedExam {
  const exam = myExams(db).find((e) => e.id === examId)
  if (!exam) throw new Error("Examination not found.")
  return exam
}

function requireEditable(exam: ManagedExam) {
  if (!isExamEditable(exam)) {
    throw new Error("This examination has already started, so it can no longer be changed.")
  }
}

function toView(db: MockDb, exam: ManagedExam): ExaminerExamView {
  const requests = db.joinRequests.filter((r) => r.examId === exam.id)
  return {
    ...exam,
    status: examStatus(exam),
    totalMarks: examTotalMarks(exam),
    passingMarks: examPassingMarks(exam),
    pendingRequestCount: requests.filter((r) => r.status === "awaiting_approval").length,
    approvedStudentCount: requests.filter((r) => r.status === "approved").length,
    attemptCount:
      db.submitted.filter((a) => a.examId === exam.id).length +
      Object.values(db.sessions).filter((s) => s.examId === exam.id).length,
  }
}

function touch(exam: ManagedExam) {
  exam.updatedAt = new Date().toISOString()
}

/* ------------------------------------------------------------------ */
/* Examinations                                                        */
/* ------------------------------------------------------------------ */

/** All my exams, most recently changed first. */
async function getMyExams(): Promise<ExaminerExamView[]> {
  await fakeNetworkDelay()
  const db = loadDb()
  return myExams(db)
    .map((exam) => toView(db, exam))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

async function getExam(examId: string): Promise<ExaminerExamView | null> {
  await fakeNetworkDelay()
  const db = loadDb()
  const exam = myExams(db).find((e) => e.id === examId)
  return exam ? toView(db, exam) : null
}

/** Turn the form values into the stored fields. */
function detailsFromForm(values: ExamDetailsValues) {
  return {
    title: values.title,
    courseCode: values.courseCode.toUpperCase(),
    courseName: values.courseName,
    description: values.description,
    durationMinutes: values.durationMinutes,
    passPercent: values.passPercent,
    instructions: values.instructions
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    proctoring: {
      webcamRequired: values.webcamRequired,
      fullScreenRequired: values.fullScreenRequired,
      tabSwitchMonitoring: values.tabSwitchMonitoring,
    },
    releaseResultsImmediately: values.releaseResultsImmediately,
  }
}

/** Create a new exam as a DRAFT (no questions, no schedule yet). */
async function createExam(values: ExamDetailsValues): Promise<ManagedExam> {
  await fakeNetworkDelay(600)
  const user = getMockCurrentUser()
  const now = new Date().toISOString()
  const exam: ManagedExam = {
    id: `exam-${Date.now()}`,
    code: null,
    examinerName: user.name,
    examinerEmail: user.email,
    startTime: null,
    endTime: null,
    published: false,
    resultsReleased: false,
    questions: [],
    createdAt: now,
    updatedAt: now,
    ...detailsFromForm(values),
  }
  updateDb((db) => db.exams.push(exam))
  return exam
}

async function updateExam(examId: string, values: ExamDetailsValues): Promise<void> {
  await fakeNetworkDelay(600)
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    Object.assign(exam, detailsFromForm(values))
    touch(exam)
  })
}

/** Only exams nobody has attempted can be deleted (keeps results and audit records safe). */
async function deleteExam(examId: string): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    if (toView(db, exam).attemptCount > 0) {
      throw new Error("Students have already attempted this examination, so it can't be deleted.")
    }
    db.exams = db.exams.filter((e) => e.id !== examId)
    db.joinRequests = db.joinRequests.filter((r) => r.examId !== examId)
  })
}

async function setSchedule(examId: string, schedule: { startTime: string; endTime: string }): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    exam.startTime = schedule.startTime
    exam.endTime = schedule.endTime
    touch(exam)
  })
}

/** What's still missing before an exam can be published. Empty list = ready. */
export function publishProblems(exam: ManagedExam): string[] {
  const problems: string[] = []
  if (exam.questions.length === 0) problems.push("Add at least one question.")
  if (!exam.startTime || !exam.endTime) problems.push("Set the exam schedule.")
  else if (new Date(exam.startTime).getTime() <= Date.now()) problems.push("The opening time must be in the future.")
  return problems
}

/** Publish: students can now join with the Exam ID (generated here the first time). */
async function publishExam(examId: string): Promise<ManagedExam> {
  await fakeNetworkDelay(600)
  return updateDb((db) => {
    const exam = requireMyExam(db, examId)
    const problems = publishProblems(exam)
    if (problems.length > 0) throw new Error(problems.join(" "))
    exam.code ??= generateExamCode(exam.courseCode) // "??=" sets it only if it's still null
    exam.published = true
    touch(exam)
    return exam
  })
}

/** Back to draft — only before the exam opens. */
async function unpublishExam(examId: string): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    if (examStatus(exam) !== "scheduled") throw new Error("Only a scheduled exam that hasn't started can be unpublished.")
    exam.published = false
    touch(exam)
  })
}

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

function questionFromForm(values: QuestionValues): Omit<ExaminerQuestion, "id"> {
  return {
    text: values.text,
    options: values.options.map((o) => o.text),
    correctIndex: values.correctIndex,
    marks: values.marks,
  }
}

async function addQuestion(examId: string, values: QuestionValues): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    exam.questions.push({ id: `${examId}-q${Date.now()}`, ...questionFromForm(values) })
    touch(exam)
  })
}

async function updateQuestion(examId: string, questionId: string, values: QuestionValues): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    const index = exam.questions.findIndex((q) => q.id === questionId)
    if (index === -1) throw new Error("Question not found.")
    exam.questions[index] = { id: questionId, ...questionFromForm(values) }
    touch(exam)
  })
}

async function deleteQuestion(examId: string, questionId: string): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    exam.questions = exam.questions.filter((q) => q.id !== questionId)
    touch(exam)
  })
}

/** Move a question one place up (-1) or down (+1). */
async function moveQuestion(examId: string, questionId: string, direction: -1 | 1): Promise<void> {
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    requireEditable(exam)
    const from = exam.questions.findIndex((q) => q.id === questionId)
    const to = from + direction
    if (from === -1 || to < 0 || to >= exam.questions.length) return
    const [moved] = exam.questions.splice(from, 1)
    exam.questions.splice(to, 0, moved)
    touch(exam)
  })
}

/* ------------------------------------------------------------------ */
/* Join requests                                                       */
/* ------------------------------------------------------------------ */

/** Join requests for my exams, newest first. */
async function getJoinRequests(): Promise<JoinRequestView[]> {
  await fakeNetworkDelay()
  const db = loadDb()
  const exams = myExams(db)
  return db.joinRequests
    .flatMap((request) => {
      const exam = exams.find((e) => e.id === request.examId)
      return exam ? [{ ...request, examTitle: exam.title, courseCode: exam.courseCode }] : []
    })
    .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
}

/** Accept or reject a student's request (use case: "Accept or reject requests"). */
async function decideJoinRequest(requestId: string, decision: Extract<JoinRequestStatus, "approved" | "rejected">) {
  await fakeNetworkDelay(300)
  updateDb((db) => {
    const request = db.joinRequests.find((r) => r.id === requestId)
    if (!request) throw new Error("Request not found.")
    requireMyExam(db, request.examId) // only for my own exams
    request.status = decision
    request.decidedAt = new Date().toISOString()
  })
}

/* ------------------------------------------------------------------ */
/* Attempts & results                                                  */
/* ------------------------------------------------------------------ */

/** Every attempt on my exams, including ones still in progress. Examiners always see scores. */
async function getAttempts(): Promise<ExamAttempt[]> {
  await fakeNetworkDelay()
  const db = loadDb()
  const examIds = new Set(myExams(db).map((e) => e.id))

  const inProgress: ExamAttempt[] = Object.values(db.sessions)
    .filter((s) => examIds.has(s.examId))
    .map((s) => ({
      id: s.attemptId,
      examId: s.examId,
      studentName: s.studentName,
      studentEmail: s.studentEmail,
      registrationNo: s.registrationNo,
      examTitle: s.examTitle,
      courseCode: s.courseCode,
      startedAt: s.startedAt,
      submittedAt: null,
      status: "in_progress",
      timeTakenMinutes: null,
      totalQuestions: s.questions.length,
      answeredCount: Object.keys(s.answers).length,
      totalMarks: s.questions.reduce((sum, q) => sum + q.marks, 0),
      passingMarks: 0,
      resultReleased: false,
      score: null,
      correctCount: null,
      incorrectCount: null,
      unansweredCount: null,
      review: [],
    }))

  return [...db.submitted.filter((a) => examIds.has(a.examId)), ...inProgress].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  )
}

/** Show (or hide again) the results of an exam to its students. */
async function setResultsReleased(examId: string, released: boolean): Promise<void> {
  await fakeNetworkDelay()
  updateDb((db) => {
    const exam = requireMyExam(db, examId)
    exam.resultsReleased = released
    touch(exam)
  })
}

export const examinerService = {
  getMyExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
  setSchedule,
  publishExam,
  unpublishExam,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  moveQuestion,
  getJoinRequests,
  decideJoinRequest,
  getAttempts,
  setResultsReleased,
}
