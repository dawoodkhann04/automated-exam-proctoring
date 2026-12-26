/**
 * Monitoring event types and their default severity
 * (same as frontend/src/config/monitoring.ts).
 */
export const CV_EVENT_TYPES = ["face_absent", "multiple_faces", "gaze_away", "prohibited_object", "audio_detected"] as const;
export const BROWSER_EVENT_TYPES = ["tab_switch", "fullscreen_exit", "camera_blocked"] as const;
export const EVENT_TYPES = [...CV_EVENT_TYPES, ...BROWSER_EVENT_TYPES] as const;
export type EventType = (typeof EVENT_TYPES)[number];
export type EventSeverity = "low" | "medium" | "high";

export const EVENT_SEVERITY: Record<EventType, EventSeverity> = {
  face_absent: "medium",
  multiple_faces: "high",
  gaze_away: "low",
  prohibited_object: "high",
  audio_detected: "medium",
  tab_switch: "medium",
  fullscreen_exit: "low",
  camera_blocked: "high",
};

export const sourceOf = (type: EventType) =>
  (BROWSER_EVENT_TYPES as readonly string[]).includes(type) ? "browser" : "cv_service";
