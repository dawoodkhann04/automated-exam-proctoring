import { ApiError, apiRequest } from "@/lib/apiClient"
import type { BrowserEventType, MonitoringEvent, ReviewStatus } from "@/types"

/**
 * Proctoring events — talks to the real backend.
 *
 * - Browser events (tab switch, full-screen exit, camera blocked) are REALLY
 *   detected by the student's exam page and stored in the database.
 * - Computer-vision events (face, phone, gaze…) currently exist only as demo
 *   rows from the seed script (isDemo: true). The real ones will be sent by the
 *   separate CV service in Iteration 2 — nothing here pretends to analyse the webcam.
 */

/* ---------------- Student side ---------------- */

/** Record something the browser noticed during the exam (FR-15, FR-17). */
async function recordBrowserEvent(attemptId: string, eventType: BrowserEventType, details: string): Promise<void> {
  await apiRequest(`/student/attempts/${attemptId}/events`, { method: "POST", body: { eventType, details } })
}

/* ---------------- Examiner side ---------------- */

/** All events on my exams, newest first. */
function getEvents(): Promise<MonitoringEvent[]> {
  return apiRequest<MonitoringEvent[]>("/examiner/events")
}

async function getEvent(eventId: string): Promise<MonitoringEvent | null> {
  try {
    return await apiRequest<MonitoringEvent>(`/examiner/events/${eventId}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/**
 * Save the examiner's decision and feedback (FR-19, FR-20).
 * "Confirmed" only means the examiner agrees it is suspicious — any
 * disciplinary action happens outside the system.
 */
async function reviewEvent(
  eventId: string,
  decision: { status: Exclude<ReviewStatus, "pending">; feedback: string },
): Promise<void> {
  await apiRequest(`/examiner/events/${eventId}/review`, { method: "PUT", body: decision })
}

export const monitoringService = { recordBrowserEvent, getEvents, getEvent, reviewEvent }
