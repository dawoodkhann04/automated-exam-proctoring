import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { monitoringService } from "@/services/monitoringService"
import type { BrowserEventType, ProctoringSettings } from "@/types"

export type CameraStatus = "off" | "starting" | "on" | "blocked" | "unsupported"

/**
 * Browser-level proctoring for the exam page (FR-15).
 *
 * What it really does:
 *  - shows the student's own webcam preview (nothing is analysed or uploaded),
 *  - records when the student leaves the exam tab,
 *  - records when the student leaves full-screen mode.
 *
 * What it does NOT do: face / phone / gaze detection. That is the separate
 * computer-vision service, connected in Iteration 2.
 */
export function useProctoring(attemptId: string, settings: ProctoringSettings) {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>(() => {
    if (!settings.webcamRequired) return "off"
    // mediaDevices is missing on non-secure (http://, non-localhost) pages and old browsers.
    return "getUserMedia" in (navigator.mediaDevices ?? {}) ? "starting" : "unsupported"
  })
  const [cameraAttempt, setCameraAttempt] = useState(0) // bump to retry
  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement)
  const [eventCount, setEventCount] = useState(0)
  const streamRef = useRef<MediaStream | null>(null)
  // Every <video> showing the camera (the sidebar on desktop, the strip on phones).
  const videoElements = useRef(new Set<HTMLVideoElement>())

  const record = useCallback(
    (type: BrowserEventType, details: string) => {
      setEventCount((n) => n + 1)
      // Fire and forget: a failed save must never interrupt the exam.
      void monitoringService.recordBrowserEvent(attemptId, type, details).catch(() => undefined)
    },
    [attemptId],
  )

  /* ---------- Webcam preview ---------- */
  useEffect(() => {
    if (!settings.webcamRequired || !navigator.mediaDevices?.getUserMedia) return
    let cancelled = false // React may run effects twice in development; ignore the stale run.

    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 360 }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        videoElements.current.forEach((video) => (video.srcObject = stream))
        setCameraStatus("on")
        // If the camera is unplugged or turned off during the exam.
        stream.getVideoTracks()[0]?.addEventListener("ended", () => {
          setCameraStatus("blocked")
          record("camera_blocked", "The webcam stopped during the exam.")
        })
      })
      .catch(() => {
        if (cancelled) return
        setCameraStatus("blocked")
        record("camera_blocked", "Webcam permission was denied or no camera was found.")
      })

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop()) // turn the camera light off
      streamRef.current = null
    }
  }, [settings.webcamRequired, cameraAttempt, record])

  /**
   * Callback ref for a <video>: shows the stream when the element appears.
   * The returned function (React 19) forgets the element when it goes away.
   */
  const attachVideo = useCallback((element: HTMLVideoElement | null) => {
    if (!element) return
    const elements = videoElements.current
    elements.add(element)
    if (streamRef.current) element.srcObject = streamRef.current
    return () => {
      elements.delete(element)
    }
  }, [])

  const retryCamera = useCallback(() => {
    setCameraStatus("starting")
    setCameraAttempt((n) => n + 1)
  }, [])

  /* ---------- Leaving the tab ---------- */
  useEffect(() => {
    if (!settings.tabSwitchMonitoring) return
    let hiddenAt: number | null = null

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now()
      } else if (hiddenAt !== null) {
        const seconds = Math.max(1, Math.round((Date.now() - hiddenAt) / 1000))
        hiddenAt = null
        record("tab_switch", `Left the exam tab for ${seconds} second${seconds === 1 ? "" : "s"}.`)
        toast.warning("You left the exam tab", { description: "This has been recorded for your examiner to review." })
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => document.removeEventListener("visibilitychange", onVisibilityChange)
  }, [settings.tabSwitchMonitoring, record])

  /* ---------- Full screen ---------- */
  useEffect(() => {
    if (!settings.fullScreenRequired) return

    function onFullscreenChange() {
      const nowFullscreen = !!document.fullscreenElement
      setIsFullscreen(nowFullscreen)
      if (!nowFullscreen) {
        record("fullscreen_exit", "Left full-screen mode.")
        toast.warning("You left full-screen mode", { description: "Please return to full screen. This has been recorded." })
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange)
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      // Leaving the exam page (e.g. after submitting): exit full screen quietly.
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    }
  }, [settings.fullScreenRequired, record])

  const enterFullscreen = useCallback(() => {
    document.documentElement.requestFullscreen?.().catch(() => {
      toast.error("Your browser blocked full-screen mode.")
    })
  }, [])

  return { cameraStatus, attachVideo, retryCamera, isFullscreen, enterFullscreen, eventCount }
}
