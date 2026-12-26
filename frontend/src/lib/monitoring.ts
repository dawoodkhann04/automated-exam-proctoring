import { EVENT_TYPES, SEVERITY_RANK } from "@/config/monitoring"
import type { EventSeverity, MonitoringEvent } from "@/types"

/** The most serious severity in a list, or null if the list is empty. */
export function highestSeverity(events: MonitoringEvent[]): EventSeverity | null {
  return events.reduce<EventSeverity | null>(
    (worst, e) => (worst === null || SEVERITY_RANK[e.severity] > SEVERITY_RANK[worst] ? e.severity : worst),
    null,
  )
}

/** Overall picture for one student's attempt, used in reports. */
export type IntegrityStatus = "no_concerns" | "needs_review" | "confirmed_concerns"

export function integrityStatus(events: MonitoringEvent[]): IntegrityStatus {
  if (events.some((e) => e.review.status === "confirmed")) return "confirmed_concerns"
  if (events.some((e) => e.review.status === "pending")) return "needs_review"
  return "no_concerns" // no events, or all dismissed
}

export const INTEGRITY_LABELS: Record<IntegrityStatus, { label: string; variant: "success" | "warning" | "destructive" }> = {
  no_concerns: { label: "No concerns", variant: "success" },
  needs_review: { label: "Needs review", variant: "warning" },
  confirmed_concerns: { label: "Confirmed concerns", variant: "destructive" },
}

/** Group events by attempt id. */
export function eventsByAttempt(events: MonitoringEvent[]) {
  const map = new Map<string, MonitoringEvent[]>()
  for (const event of events) map.set(event.attemptId, [...(map.get(event.attemptId) ?? []), event])
  return map
}

/** Count events by severity, e.g. { high: 1, medium: 2, low: 0 }. */
export function severityCounts(events: MonitoringEvent[]): Record<EventSeverity, number> {
  const counts = { high: 0, medium: 0, low: 0 }
  for (const e of events) counts[e.severity]++
  return counts
}

export function eventLabel(event: MonitoringEvent) {
  return EVENT_TYPES[event.eventType].label
}

/** Turn rows into CSV text (quotes values so commas in names don't break columns). */
export function toCsv(rows: (string | number)[][]) {
  return rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n")
}

/** Ask the browser to download some text as a file. */
export function downloadTextFile(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
