import type { EventSeverity, ReviewStatus } from "./index"

/**
 * Proctoring (monitoring) data shapes.
 * Follows docs/database-design.md: MonitoringEvents (section 5) + Reviews (section 6).
 */

/** Things the separate computer-vision service reports (FR-10 to FR-14). */
export type CvEventType = "face_absent" | "multiple_faces" | "gaze_away" | "prohibited_object" | "audio_detected"

/** Things the browser itself can notice during the exam (FR-15). */
export type BrowserEventType = "tab_switch" | "fullscreen_exit" | "camera_blocked"

export type MonitoringEventType = CvEventType | BrowserEventType

/** Who produced the event. */
export type EventSource = "cv_service" | "browser"

/** The examiner's review of one event (the Reviews collection). */
export interface EventReview {
  status: ReviewStatus
  feedback: string
  reviewerName: string | null
  reviewedAt: string | null
}

/** One recorded monitoring event (the MonitoringEvents collection). */
export interface MonitoringEvent {
  id: string
  examId: string
  attemptId: string
  examTitle: string
  studentName: string
  studentEmail: string
  registrationNo: string
  eventType: MonitoringEventType
  source: EventSource
  timestamp: string
  severity: EventSeverity
  /** Short explanation, e.g. "Left the exam tab for 12 seconds". */
  details: string
  /** Where the snapshot is stored. null = no image (browser events). */
  evidencePath: string | null
  /** true = sample data made up for the demo (not from a real detector). */
  isDemo: boolean
  review: EventReview
}
