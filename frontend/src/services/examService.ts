import { examStatus, toStudentExam } from "@/lib/exams"
import { getMockCurrentUser, registrationNoFor } from "@/mocks/currentUser"
import { loadDb, updateDb, type MockDb } from "@/mocks/mockDb"
import type {
  ExamAttempt,
  ExamQuestion,
  ExamSession,
  ManagedExam,
  QuestionReview,
  StudentAttemptState,
  StudentExam,
} from "@/types"

/**
 * ⚠️ MOCK exam service for the STUDENT portal.
 *
 * It reads and writes the shared pretend database (mocks/mockDb.ts), the same
 * one the examiner portal uses. When the backend is ready, each function will
 * call the API instead, e.g. getAvailableExams() → GET /api/student/exams/available.
 * Pages won't change.
 */

function fakeNetworkDelay(ms = 400) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const sameEmail = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Has this student started or finished this exam? */
function attemptStateFor(db: MockDb, examId: string, email: string): StudentAttemptState {
  if (db.submitted.some((a) => a.examId === examId && sameEmail(a.studentEmail, email) && a.status !== "in_progress"))
    return "submitted"
  if (Object.values(db.sessions).some((s) => s.examId === examId && sameEmail(s.studentEmail, email)))
    return "in_progress"
  return "none"
}

/** Published exams this student has asked to join, with their access status. */
function studentExams(db: MockDb): StudentExam[] {
  const user = getMockCurrentUser()
  return db.exams.flatMap((exam) => {
    if (!exam.published) return []
    const request = db.joinRequests.find((r) => r.examId === exam.id && sameEmail(r.studentEmail, user.email))
    if (!request) return []
    return [
      {
        ...toStudentExam(exam),
        accessStatus: request.status,
        attemptState: attemptStateFor(db, exam.id, user.email),
      },
    ]
  })
}

const byStartTime = (a: StudentExam, b: StudentExam) =>
  new Date(a.startTime).getTime() - new Date(b.startTime).getTime()

/** Exams the student is approved for, open right now and not yet submitted. */
async function getAvailableExams(): Promise<StudentExam[]> {
  await fakeNetworkDelay()
  return studentExams(loadDb())
    .filter((exam) => exam.accessStatus === "approved" && exam.status === "live" && exam.attemptState !== "submitted")
    .sort((a, b) => new Date(a.endTime).getTime() - new Date(b.endTime).getTime()) // closing soonest first
}

/** Exams scheduled for the future (approved or still awaiting approval). */
async function getUpcomingExams(): Promise<StudentExam[]> {
  await fakeNetworkDelay()
  return studentExams(loadDb())
    .filter((exam) => exam.status === "scheduled" && exam.accessStatus !== "rejected")
    .sort(byStartTime)
}

/** Join requests the examiner has not answered yet. */
async function getPendingRequests(): Promise<StudentExam[]> {
  await fakeNetworkDelay()
  return studentExams(loadDb()).filter((exam) => exam.accessStatus === "awaiting_approval")
}

/** One exam by id (only if the student has requested it). */
async function getExamById(examId: string): Promise<StudentExam | null> {
  await fakeNetworkDelay()
  return studentExams(loadDb()).find((exam) => exam.id === examId) ?? null
}

/**
 * Request access to an exam with its Exam ID (FR: "Enter Exam ID → Request to join").
 * The examiner then accepts or rejects the request in the examiner portal.
 */
async function requestToJoin(code: string): Promise<StudentExam> {
  await fakeNetworkDelay(700)
  const user = getMockCurrentUser()
  return updateDb((db) => {
    const exam = db.exams.find((e) => e.published && e.code?.toLowerCase() === code.trim().toLowerCase())
    if (!exam || examStatus(exam) === "completed") {
      throw new Error("No open examination was found with this Exam ID. Check the ID with your examiner.")
    }
    if (db.joinRequests.some((r) => r.examId === exam.id && sameEmail(r.studentEmail, user.email))) {
      throw new Error("You have already requested access to this examination.")
    }
    db.joinRequests.push({
      id: `req-${Date.now()}`,
      examId: exam.id,
      studentName: user.name,
      studentEmail: user.email,
      registrationNo: registrationNoFor(user.email),
      requestedAt: new Date().toISOString(),
      status: "awaiting_approval",
      decidedAt: null,
    })
    return { ...toStudentExam(exam), accessStatus: "awaiting_approval", attemptState: "none" }
  })
}

/* ------------------------------------------------------------------ */
/* Taking an examination                                               */
/* ------------------------------------------------------------------ */

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"]

/** Remove the correct answers before sending questions to the browser. */
function toStudentQuestions(exam: ManagedExam): ExamQuestion[] {
  return exam.questions.map((question, index) => ({
    id: question.id,
    number: index + 1,
    text: question.text,
    marks: question.marks,
    options: question.options.map((text, oIndex) => ({
      id: `${question.id}-o${oIndex + 1}`,
      label: OPTION_LABELS[oIndex],
      text,
    })),
  }))
}

/**
 * Start the exam, or RESUME it if already started (e.g. after a refresh).
 * The end time is fixed when the attempt starts, so reloading can't add time.
 */
async function startAttempt(examId: string): Promise<ExamSession> {
  await fakeNetworkDelay(600)
  const user = getMockCurrentUser()

  return updateDb((db) => {
    const studentExam = studentExams(db).find((e) => e.id === examId)
    const exam = db.exams.find((e) => e.id === examId)
    if (!studentExam || !exam || studentExam.accessStatus !== "approved") {
      throw new Error("You are not allowed to take this examination.")
    }
    if (studentExam.attemptState === "submitted") {
      throw new Error("You have already submitted this examination.")
    }
    const existing = Object.values(db.sessions).find((s) => s.examId === examId && sameEmail(s.studentEmail, user.email))
    if (existing) return existing

    if (examStatus(exam) !== "live") {
      throw new Error("This examination is not open right now.")
    }

    const now = Date.now()
    // Time runs out at the exam duration, or when the exam window closes — whichever is first.
    const endsAt = Math.min(now + exam.durationMinutes * 60_000, new Date(exam.endTime!).getTime())

    const session: ExamSession = {
      attemptId: `att-${now}`,
      examId: exam.id,
      examTitle: exam.title,
      courseCode: exam.courseCode,
      startedAt: new Date(now).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      questions: toStudentQuestions(exam),
      answers: {},
      flagged: [],
      proctoring: exam.proctoring,
      studentName: user.name,
      studentEmail: user.email,
      registrationNo: registrationNoFor(user.email),
    }
    db.sessions[session.attemptId] = session
    return session
  })
}

/** Save (or clear, with optionId = null) the answer to one question. */
async function saveAnswer(attemptId: string, questionId: string, optionId: string | null): Promise<void> {
  await fakeNetworkDelay(350)
  updateDb((db) => {
    const session = db.sessions[attemptId]
    if (!session) throw new Error("This attempt is no longer active.")
    if (new Date(session.endsAt).getTime() < Date.now() - 5_000) throw new Error("Time is up for this attempt.")
    if (optionId) session.answers[questionId] = optionId
    else delete session.answers[questionId]
  })
}

/** Mark / unmark a question "for review". */
async function setFlag(attemptId: string, questionId: string, flagged: boolean): Promise<void> {
  updateDb((db) => {
    const session = db.sessions[attemptId]
    if (!session) return
    session.flagged = flagged
      ? [...new Set([...session.flagged, questionId])]
      : session.flagged.filter((id) => id !== questionId)
  })
}

/**
 * Submit the attempt and mark it ("basic result calculation").
 * `auto` = true when the timer ran out.
 */
async function submitAttempt(attemptId: string, auto: boolean): Promise<ExamAttempt> {
  await fakeNetworkDelay(800)
  return updateDb((db) => {
    const session = db.sessions[attemptId]
    if (!session) {
      // Already submitted (e.g. double click): return the stored result.
      const done = db.submitted.find((a) => a.id === attemptId)
      if (done) return done
      throw new Error("This attempt could not be found.")
    }

    const exam = db.exams.find((e) => e.id === session.examId)!

    let score = 0
    let correctCount = 0
    let incorrectCount = 0
    const review: QuestionReview[] = session.questions.map((question) => {
      // The real answer key, looked up on the "server".
      const keyQuestion = exam.questions.find((q) => q.id === question.id)
      const correctOption = keyQuestion ? question.options[keyQuestion.correctIndex] : undefined
      const chosen = question.options.find((o) => o.id === session.answers[question.id]) ?? null
      const isCorrect = !!chosen && chosen.id === correctOption?.id
      if (chosen) {
        if (isCorrect) correctCount++
        else incorrectCount++
      }
      if (isCorrect) score += question.marks
      return {
        number: question.number,
        question: question.text,
        yourAnswer: chosen?.text ?? null,
        correctAnswer: correctOption?.text ?? "—",
        marks: question.marks,
        marksAwarded: isCorrect ? question.marks : 0,
      }
    })

    const total = session.questions.reduce((sum, q) => sum + q.marks, 0)
    const submittedAt = Date.now()
    const answeredCount = correctCount + incorrectCount
    const attempt: ExamAttempt = {
      id: session.attemptId,
      examId: exam.id,
      studentName: session.studentName,
      studentEmail: session.studentEmail,
      registrationNo: session.registrationNo,
      examTitle: exam.title,
      courseCode: exam.courseCode,
      startedAt: session.startedAt,
      submittedAt: new Date(submittedAt).toISOString(),
      status: auto ? "auto_submitted" : "submitted",
      timeTakenMinutes: Math.max(1, Math.round((submittedAt - new Date(session.startedAt).getTime()) / 60_000)),
      totalQuestions: session.questions.length,
      answeredCount,
      totalMarks: total,
      passingMarks: Math.ceil((total * exam.passPercent) / 100),
      resultReleased: exam.releaseResultsImmediately,
      score,
      correctCount,
      incorrectCount,
      unansweredCount: session.questions.length - answeredCount,
      review,
    }

    delete db.sessions[attemptId]
    db.submitted.push(attempt)
    return hideUnreleased(db, attempt)
  })
}

/* ------------------------------------------------------------------ */
/* Results & history                                                   */
/* ------------------------------------------------------------------ */

/**
 * Never send marks to the student before they're released — either straight
 * away (exam setting) or when the examiner presses "Release results".
 */
function hideUnreleased(db: MockDb, attempt: ExamAttempt): ExamAttempt {
  const exam = db.exams.find((e) => e.id === attempt.examId)
  const released = attempt.resultReleased || !!exam?.resultsReleased
  if (released) return { ...attempt, resultReleased: true }
  return { ...attempt, score: null, correctCount: null, incorrectCount: null, unansweredCount: null, review: [] }
}

function myAttempts(db: MockDb): ExamAttempt[] {
  const user = getMockCurrentUser()
  return db.submitted
    .filter((a) => sameEmail(a.studentEmail, user.email) && a.status !== "in_progress")
    .map((a) => hideUnreleased(db, a))
}

/** All of the student's attempts, newest first. */
async function getAttempts(): Promise<ExamAttempt[]> {
  await fakeNetworkDelay()
  return myAttempts(loadDb()).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
}

async function getAttemptById(attemptId: string): Promise<ExamAttempt | null> {
  await fakeNetworkDelay()
  return myAttempts(loadDb()).find((attempt) => attempt.id === attemptId) ?? null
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
