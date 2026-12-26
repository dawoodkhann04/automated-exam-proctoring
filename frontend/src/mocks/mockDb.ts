import { MOCK_DB_STORAGE_KEY } from "@/config/storage"
import type { ExamAttempt, ExamSession, JoinRequest, ManagedExam, MonitoringEvent } from "@/types"

import { createSeedData } from "./seed"

/**
 * ⚠️ A tiny pretend "database" kept in the browser's localStorage.
 *
 * It plays the role of MongoDB until the backend exists:
 *   exams        → Exams + Questions collections
 *   joinRequests → students' requests to join exams
 *   sessions     → attempts in progress
 *   submitted    → ExamAttempts collection
 *   events       → MonitoringEvents (+ their Reviews)
 *
 * Both portals use it, so changes made by the examiner are seen by students.
 */

/** Bump this when the shape changes: old saved data is then replaced with fresh seed data. */
const DB_VERSION = 4

export interface MockDb {
  version: number
  exams: ManagedExam[]
  joinRequests: JoinRequest[]
  /** In-progress attempts, by attemptId. */
  sessions: Record<string, ExamSession>
  submitted: ExamAttempt[]
  events: MonitoringEvent[]
}

function freshDb(): MockDb {
  return { version: DB_VERSION, sessions: {}, ...createSeedData() }
}

export function loadDb(): MockDb {
  try {
    const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY)
    if (raw) {
      const db = JSON.parse(raw) as MockDb
      if (db.version === DB_VERSION) return db
    }
  } catch {
    // Broken data in storage: fall through and start fresh.
  }
  const db = freshDb()
  saveDb(db)
  return db
}

export function saveDb(db: MockDb) {
  localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db))
}

/** Load, change, save — in one call. Returns whatever `change` returns. */
export function updateDb<T>(change: (db: MockDb) => T): T {
  const db = loadDb()
  const result = change(db)
  saveDb(db)
  return result
}
