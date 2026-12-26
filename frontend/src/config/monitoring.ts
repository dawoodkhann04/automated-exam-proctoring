import {
  AppWindow,
  CameraOff,
  Eye,
  Maximize,
  Mic,
  Smartphone,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react"

import type { EventSeverity, EventSource, MonitoringEventType } from "@/types"

export interface EventTypeInfo {
  label: string
  description: string
  icon: LucideIcon
  source: EventSource
  /** Severity used when the event is recorded. */
  severity: EventSeverity
  /** The requirement this comes from (docs/requirements.md). */
  requirement: string
}

/** One description per event type, so every screen names events the same way. */
export const EVENT_TYPES: Record<MonitoringEventType, EventTypeInfo> = {
  face_absent: {
    label: "Face not visible",
    description: "No face was detected in the webcam frame.",
    icon: UserX,
    source: "cv_service",
    severity: "medium",
    requirement: "FR-10",
  },
  multiple_faces: {
    label: "Multiple faces",
    description: "More than one person was detected in the webcam frame.",
    icon: Users,
    source: "cv_service",
    severity: "high",
    requirement: "FR-11",
  },
  gaze_away: {
    label: "Looking away",
    description: "Head or eyes were turned away from the screen for a while.",
    icon: Eye,
    source: "cv_service",
    severity: "low",
    requirement: "FR-12",
  },
  prohibited_object: {
    label: "Prohibited object",
    description: "An object such as a mobile phone or book was detected.",
    icon: Smartphone,
    source: "cv_service",
    severity: "high",
    requirement: "FR-13",
  },
  audio_detected: {
    label: "Voices detected",
    description: "Talking was detected through the microphone.",
    icon: Mic,
    source: "cv_service",
    severity: "medium",
    requirement: "FR-14",
  },
  tab_switch: {
    label: "Left the exam tab",
    description: "The student switched to another tab or window.",
    icon: AppWindow,
    source: "browser",
    severity: "medium",
    requirement: "FR-15",
  },
  fullscreen_exit: {
    label: "Exited full screen",
    description: "The student left full-screen mode.",
    icon: Maximize,
    source: "browser",
    severity: "low",
    requirement: "FR-15",
  },
  camera_blocked: {
    label: "Camera unavailable",
    description: "The webcam was blocked or could not be started.",
    icon: CameraOff,
    source: "browser",
    severity: "high",
    requirement: "FR-15",
  },
}

export const SOURCE_LABELS: Record<EventSource, string> = {
  cv_service: "Computer vision",
  browser: "Browser",
}

/** For sorting: high first. */
export const SEVERITY_RANK: Record<EventSeverity, number> = { high: 3, medium: 2, low: 1 }
