import { AUTH_STORAGE_KEY } from "@/config/storage"
import type { CurrentUser } from "@/types"

import { DEMO_STUDENT } from "./exams"

/**
 * ⚠️ MOCK ONLY. The fake services use this to know who is calling them.
 *
 * A real server reads this from the JWT sent with every request (Phase 2),
 * so the browser can never pretend to be someone else.
 */
export function getMockCurrentUser(): CurrentUser {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY)
  if (!raw) throw new Error("You are not logged in.")
  return JSON.parse(raw) as CurrentUser
}

/** Registration number for a student (only the demo student has one in the mock data). */
export function registrationNoFor(email: string) {
  return email.toLowerCase() === DEMO_STUDENT.studentEmail ? DEMO_STUDENT.registrationNo : "—"
}
