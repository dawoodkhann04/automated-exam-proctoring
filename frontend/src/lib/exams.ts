import type { Exam, ExamStatus, ManagedExam } from "@/types"

/**
 * Rules about exams that both portals (and the fake server) share.
 * Keeping them in one file means "live", "total marks" etc. are calculated
 * the same way everywhere.
 */

export function examTotalMarks(exam: Pick<ManagedExam, "questions">) {
  return exam.questions.reduce((sum, q) => sum + q.marks, 0)
}

/** Marks needed to pass, rounded up (e.g. 50% of 25 → 13). */
export function examPassingMarks(exam: Pick<ManagedExam, "questions" | "passPercent">) {
  return Math.ceil((examTotalMarks(exam) * exam.passPercent) / 100)
}

/**
 * Status is worked out from the clock, never stored, so it is always right:
 * not published → draft; before start → scheduled; during → live; after → completed.
 */
export function examStatus(exam: ManagedExam, now = Date.now()): ExamStatus {
  if (!exam.published || !exam.startTime || !exam.endTime) return "draft"
  if (now < new Date(exam.startTime).getTime()) return "scheduled"
  if (now <= new Date(exam.endTime).getTime()) return "live"
  return "completed"
}

/** Questions, details and settings can only change before the exam opens. */
export function isExamEditable(exam: ManagedExam) {
  const status = examStatus(exam)
  return status === "draft" || status === "scheduled"
}

/** The student-facing view of an exam (no correct answers, no examiner-only fields). */
export function toStudentExam(exam: ManagedExam): Exam {
  return {
    id: exam.id,
    code: exam.code ?? "",
    title: exam.title,
    courseCode: exam.courseCode,
    courseName: exam.courseName,
    examinerName: exam.examinerName,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    totalQuestions: exam.questions.length,
    totalMarks: examTotalMarks(exam),
    passingMarks: examPassingMarks(exam),
    startTime: exam.startTime ?? "",
    endTime: exam.endTime ?? "",
    status: examStatus(exam),
    instructions: exam.instructions,
    proctoring: exam.proctoring,
    releaseResultsImmediately: exam.releaseResultsImmediately,
  }
}

/** A short shareable Exam ID like "CS201-7K2P" (no 0/O or 1/I to avoid confusion). */
export function generateExamCode(courseCode: string) {
  const prefix = courseCode.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6) || "EXAM"
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let suffix = ""
  for (let i = 0; i < 4; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)]
  return `${prefix}-${suffix}`
}

/** Can students see their marks for this exam? */
export function areResultsVisible(exam: Pick<ManagedExam, "resultsReleased" | "releaseResultsImmediately">) {
  return exam.resultsReleased || exam.releaseResultsImmediately
}
