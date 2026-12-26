import { Camera, CameraOff, Loader2, RotateCw, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { CameraStatus } from "@/hooks/exam/useProctoring"
import type { ProctoringSettings } from "@/types"

interface MonitoringPanelProps {
  settings: ProctoringSettings
  cameraStatus: CameraStatus
  /** Callback ref for the <video> element showing the webcam. */
  attachVideo: (element: HTMLVideoElement | null) => (() => void) | undefined
  onRetryCamera: () => void
  eventCount: number
}

/**
 * The student's webcam preview and monitoring status during the exam.
 * The preview is only shown to the student — no detection runs in the
 * browser. Face/object detection comes from the CV service (Iteration 2).
 */
export function MonitoringPanel({
  settings,
  cameraStatus,
  attachVideo,
  onRetryCamera,
  eventCount,
}: MonitoringPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4 text-primary" /> Proctoring
        </span>
        {cameraStatus === "on" && (
          <span className="flex items-center gap-1.5 text-xs font-medium text-destructive">
            <span className="size-1.5 animate-pulse rounded-full bg-destructive" /> Camera on
          </span>
        )}
      </div>

      {settings.webcamRequired ? (
        <div className="relative aspect-video overflow-hidden rounded-lg border bg-slate-900">
          {/* Mirrored, like a mirror — what students expect from a selfie camera */}
          <video
            ref={attachVideo}
            autoPlay
            playsInline
            muted
            className={cameraStatus === "on" ? "size-full -scale-x-100 object-cover" : "hidden"}
            aria-label="Your webcam preview"
          />
          {cameraStatus !== "on" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-slate-300">
              {cameraStatus === "starting" ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  <p className="text-xs">Starting camera… allow access if your browser asks.</p>
                </>
              ) : (
                <>
                  <CameraOff className="size-5" />
                  <p className="text-xs">
                    {cameraStatus === "unsupported"
                      ? "This browser can't use a webcam."
                      : "Camera blocked. Allow camera access in your browser, then try again."}
                  </p>
                  {cameraStatus === "blocked" && (
                    <Button size="sm" variant="secondary" onClick={onRetryCamera}>
                      <RotateCw /> Try again
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          <Camera className="size-4" /> Webcam not required for this exam.
        </div>
      )}

      <ul className="space-y-1 text-xs text-muted-foreground">
        {settings.tabSwitchMonitoring && <li>• Leaving this tab is recorded.</li>}
        {settings.fullScreenRequired && <li>• Leaving full screen is recorded.</li>}
        <li>
          • Events recorded this session: <span className="font-medium text-foreground tabular-nums">{eventCount}</span>
        </li>
      </ul>
      <p className="text-xs text-muted-foreground">
        Recorded events are reviewed by your examiner. Nothing is decided automatically.
      </p>
    </div>
  )
}
