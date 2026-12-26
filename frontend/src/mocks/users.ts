import type { CurrentUser } from "@/types"

/**
 * Fake users for building the UI before the backend login exists.
 * These will be replaced by the real logged-in user in Phase 2.
 */
export const mockStudent: CurrentUser = {
  name: "Ayesha Khan",
  email: "ayesha.khan@student.edu",
  role: "student",
}

export const mockExaminer: CurrentUser = {
  name: "Dr. Imran Ali",
  email: "imran.ali@university.edu",
  role: "examiner",
}
