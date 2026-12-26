import type { AttemptStatus, ExamStatus, JoinRequestStatus } from "./index"

/**
 * Data shapes for examinations, as the student portal sees them.
 * They follow docs/database-design.md (Exams, ExamAttempts) so the real
 * API in later phases can return the same structure.
 */

/**
 * Proctoring rules the examiner turned on for an exam.
 * (Who may enter is not a setting: as in the diagrams, every student enters
 * the Exam ID and the examiner accepts or rejects the join request.)
 */
export interface ProctoringSettings {
  webcamRequired: boolean
  fullScreenRequired: boolean
  tabSwitchMonitoring: boolean
}

export interface Exam {
  id: string
  /** The short "Exam ID" students type to request access, e.g. "CS310-4F7K". */
  code: string
  title: string
  courseCode: string
  courseName: string
  examinerName: string
  description: string
  durationMinutes: number
  totalQuestions: number
  totalMarks: number
  passingMarks: number
  /** ISO date-time strings, e.g. "2027-01-12T10:00:00.000Z". */
  startTime: string
  endTime: string
  status: ExamStatus
  instructions: string[]
  proctoring: ProctoringSettings
  /** true = students see their score right after submitting; false = examiner releases it later. */
  releaseResultsImmediately: boolean
}

/** Where the student is with an exam: not started, started (can resume), or done. */
export type StudentAttemptState = "none" | "in_progress" | "submitted"

/** An exam plus this student's access to it. */
export interface StudentExam extends Exam {
  accessStatus: JoinRequestStatus
  attemptState: StudentAttemptState
}

/** One answer choice. The correct answer is never sent to the browser. */
export interface ExamOption {
  id: string
  /** "A", "B", "C", "D" */
  label: string
  text: string
}

/** A question as the student sees it during the exam (no correct answer!). */
export interface ExamQuestion {
  id: string
  number: number
  text: string
  options: ExamOption[]
  marks: number
}

/** A live exam attempt: what the exam page needs to run. */
export interface ExamSession {
  attemptId: string
  examId: string
  examTitle: string
  courseCode: string
  startedAt: string
  /** When time runs out (set by the "server", so refreshing can't reset the timer). */
  endsAt: string
  questions: ExamQuestion[]
  /** questionId → chosen optionId */
  answers: Record<string, string>
  /** questionIds the student marked to review later */
  flagged: string[]
  /** Monitoring rules for this exam (webcam, full screen, tab switches). */
  proctoring: ProctoringSettings
  /** Who is taking it (the real server knows this from the login token). */
  studentName: string
  studentEmail: string
  registrationNo: string
}

/** Per-question review shown on the result page (when the examiner allows it). */
export interface QuestionReview {
  number: number
  question: string
  yourAnswer: string | null // null = not answered
  correctAnswer: string
  marks: number
  marksAwarded: number
}

/** One finished (or in-progress) attempt by a student. */
export interface ExamAttempt {
  id: string
  examId: string
  studentName: string
  studentEmail: string
  registrationNo: string
  examTitle: string
  courseCode: string
  startedAt: string
  submittedAt: string | null
  status: AttemptStatus
  timeTakenMinutes: number | null
  totalQuestions: number
  answeredCount: number
  totalMarks: number
  passingMarks: number
  /** Results are hidden until the examiner releases them. */
  resultReleased: boolean
  score: number | null
  correctCount: number | null
  incorrectCount: number | null
  unansweredCount: number | null
  review: QuestionReview[]
}
