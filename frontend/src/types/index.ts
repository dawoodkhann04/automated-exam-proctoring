/**
 * Shared TypeScript types used across the frontend.
 *
 * Keeping them in one place means a page, a component and (later) the API
 * client all agree on the exact same names and values.
 */

/** The two user roles defined in the requirements (FR-02). */
export type UserRole = "student" | "examiner"

/** Lifecycle of an examination created by an examiner. */
export type ExamStatus = "draft" | "scheduled" | "published" | "live" | "completed"

/** State of one student's attempt at an examination. */
export type AttemptStatus = "not_started" | "in_progress" | "submitted" | "auto_submitted"

/** How serious a proctoring (monitoring) event is. */
export type EventSeverity = "low" | "medium" | "high"

/** Examiner's decision about a flagged monitoring event. */
export type ReviewStatus = "pending" | "confirmed" | "dismissed"

/** A student's request to join an exam using its Exam ID (examiner accepts/rejects). */
export type JoinRequestStatus = "awaiting_approval" | "approved" | "rejected"

/** Final outcome of a marked attempt. */
export type ResultOutcome = "passed" | "failed" | "result_pending"

/** Every status value the <StatusBadge> component knows how to display. */
export type StatusValue =
  | ExamStatus
  | AttemptStatus
  | EventSeverity
  | ReviewStatus
  | JoinRequestStatus
  | ResultOutcome

/** The logged-in user, as returned by the backend (never includes the password). */
export interface CurrentUser {
  /** Database id. Optional only because the design-system demo users have none. */
  id?: string
  name: string
  email: string
  role: UserRole
  phone?: string
  /** Students only, e.g. "FA22-BCS-045". */
  registrationNo?: string
}

export * from "./exam"
export * from "./examiner"
export * from "./monitoring"
