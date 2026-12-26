import type { ExamStatus, JoinRequestStatus, ProctoringSettings } from "./index"

/**
 * Data shapes for the examiner portal. A ManagedExam is the full record
 * (matches the Exams + Questions collections in docs/database-design.md);
 * students only ever see a cut-down version without correct answers.
 */

/** A multiple-choice question including its correct answer (examiner-only). */
export interface ExaminerQuestion {
  id: string
  text: string
  /** 2 to 6 answer choices. */
  options: string[]
  /** Index into `options` of the right answer (0 = first). */
  correctIndex: number
  marks: number
}

export interface ManagedExam {
  id: string
  /** Exam ID shared with students. Generated when the exam is first published. */
  code: string | null
  title: string
  courseCode: string
  courseName: string
  description: string
  examinerName: string
  examinerEmail: string
  durationMinutes: number
  /** Percentage needed to pass, e.g. 50. Pass marks are worked out from the total. */
  passPercent: number
  /** null until the examiner sets a schedule. */
  startTime: string | null
  endTime: string | null
  published: boolean
  /** Examiner pressed "Release results". */
  resultsReleased: boolean
  releaseResultsImmediately: boolean
  instructions: string[]
  proctoring: ProctoringSettings
  questions: ExaminerQuestion[]
  createdAt: string
  updatedAt: string
}

/** A ManagedExam plus numbers the examiner screens need. */
export interface ExaminerExamView extends ManagedExam {
  status: ExamStatus
  totalMarks: number
  passingMarks: number
  pendingRequestCount: number
  approvedStudentCount: number
  attemptCount: number
}

/** A student's request to join an exam with its Exam ID. */
export interface JoinRequest {
  id: string
  examId: string
  studentName: string
  studentEmail: string
  registrationNo: string
  requestedAt: string
  status: JoinRequestStatus
  decidedAt: string | null
}

/** A join request with the exam's name attached, for lists. */
export interface JoinRequestView extends JoinRequest {
  examTitle: string
  courseCode: string
}
