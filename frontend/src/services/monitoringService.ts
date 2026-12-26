import { EVENT_TYPES } from "@/config/monitoring"
import { getMockCurrentUser } from "@/mocks/currentUser"
import { loadDb, updateDb, type MockDb } from "@/mocks/mockDb"
import type { BrowserEventType, MonitoringEvent, ReviewStatus } from "@/types"

/**
 * ⚠️ MOCK service for proctoring events.
 *
 * - Browser events (tab switch, full-screen exit, camera blocked) are REALLY
 *   detected by the student's exam page and recorded here.
 * - Computer-vision events (face, phone, gaze…) only exist as sample data
 *   (isDemo: true). The real ones will be sent by the separate CV service
 *   in Iteration 2 — nothing here pretends to analyse the webcam.
 */

function fakeNetworkDelay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const sameEmail = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** IDs of exams owned by the logged-in examiner. */
function myExamIds(db: MockDb) {
  const user = getMockCurrentUser()
  return new Set(db.exams.filter((e) => sameEmail(e.examinerEmail, user.email)).map((e) => e.id))
}

/* ---------------- Student side ---------------- */

/** Record something the browser noticed during the exam (FR-15, FR-17). */
async function recordBrowserEvent(attemptId: string, eventType: BrowserEventType, details: string): Promise<void> {
  await fakeNetworkDelay(150)
  const user = getMockCurrentUser()
  updateDb((db) => {
    const session = db.sessions[attemptId]
    // Only the student taking this attempt can add events to it.
    if (!session || !sameEmail(session.studentEmail, user.email)) return
    const info = EVENT_TYPES[eventType]
    db.events.push({
      id: `evt-${Date.now()}`,
      examId: session.examId,
      attemptId,
      examTitle: session.examTitle,
      studentName: session.studentName,
      studentEmail: session.studentEmail,
      registrationNo: session.registrationNo,
      eventType,
      source: "browser",
      timestamp: new Date().toISOString(),
      severity: info.severity,
      details,
      evidencePath: null,
      isDemo: false,
      review: { status: "pending", feedback: "", reviewerName: null, reviewedAt: null },
    })
  })
}

/* ---------------- Examiner side ---------------- */

/** All events on my exams, newest first. */
async function getEvents(): Promise<MonitoringEvent[]> {
  await fakeNetworkDelay()
  const db = loadDb()
  const mine = myExamIds(db)
  return db.events
    .filter((e) => mine.has(e.examId))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

async function getEvent(eventId: string): Promise<MonitoringEvent | null> {
  await fakeNetworkDelay()
  const db = loadDb()
  const event = db.events.find((e) => e.id === eventId)
  return event && myExamIds(db).has(event.examId) ? event : null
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
  await fakeNetworkDelay(400)
  const user = getMockCurrentUser()
  updateDb((db) => {
    const event = db.events.find((e) => e.id === eventId)
    if (!event || !myExamIds(db).has(event.examId)) throw new Error("Event not found.")
    event.review = {
      status: decision.status,
      feedback: decision.feedback.trim(),
      reviewerName: user.name,
      reviewedAt: new Date().toISOString(),
    }
  })
}

export const monitoringService = { recordBrowserEvent, getEvents, getEvent, reviewEvent }
