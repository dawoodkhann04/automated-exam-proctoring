import type { ExamAttempt, ResultOutcome } from "@/types"

import { toPercent } from "./format"

/** Passed / failed / pending for one attempt. */
export function getOutcome(attempt: ExamAttempt): ResultOutcome {
  if (!attempt.resultReleased || attempt.score === null) return "result_pending"
  return attempt.score >= attempt.passingMarks ? "passed" : "failed"
}

/** Only attempts whose marks have been released by the examiner. */
export function releasedAttempts(attempts: ExamAttempt[]) {
  return attempts.filter((a) => a.resultReleased && a.score !== null)
}

/** Average percentage across released results, or null if there are none. */
export function averagePercent(attempts: ExamAttempt[]) {
  const released = releasedAttempts(attempts)
  if (released.length === 0) return null
  const total = released.reduce((sum, a) => sum + toPercent(a.score ?? 0, a.totalMarks), 0)
  return Math.round(total / released.length)
}

/**
 * Passed / failed for the EXAMINER, who always sees marks even before release.
 * Attempts still in progress have no score yet → "result_pending".
 */
export function scoreOutcome(attempt: ExamAttempt): ResultOutcome {
  if (attempt.score === null) return "result_pending"
  return attempt.score >= attempt.passingMarks ? "passed" : "failed"
}
