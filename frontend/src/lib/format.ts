/**
 * Helpers that turn raw values (ISO dates, minutes, scores) into text
 * people can read. Using them everywhere keeps every screen consistent.
 */

const LOCALE = "en-GB" // day-month-year order, e.g. "12 Jan 2027"

/** "Tue, 12 Jan 2027, 10:00" */
export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

/** "12 Jan 2027" */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso))
}

/** "10:00" */
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
}

/** 45 → "45 min", 90 → "1 h 30 min", 120 → "2 h" */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) return `${mins} min`
  return mins === 0 ? `${hours} h` : `${hours} h ${mins} min`
}

/** "in 2 days", "in 3 hours", "5 minutes ago" */
export function formatRelative(iso: string) {
  const diffMs = new Date(iso).getTime() - Date.now()
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" })
  const minutes = Math.round(diffMs / 60_000)
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute")
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour")
  return rtf.format(Math.round(hours / 24), "day")
}

/** 16 of 20 → 80 (a whole-number percentage). */
export function toPercent(score: number, total: number) {
  return total === 0 ? 0 : Math.round((score / total) * 100)
}

/**
 * ISO string → value for <input type="datetime-local"> in the user's own time zone,
 * e.g. "2027-01-12T10:00". (toISOString() would give UTC time, which looks wrong.)
 */
export function toDateTimeLocal(iso: string) {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
