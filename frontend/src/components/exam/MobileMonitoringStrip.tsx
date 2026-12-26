import { CameraOff, Loader2, RotateCw, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { CameraStatus } from "@/hooks/exam/useProctoring"
import type { ProctoringSettings } from "@/types"

interface MobileMonitoringStripProps {
  settings: ProctoringSettings
  cameraStatus: CameraStatus
  attachVideo: (element: HTMLVideoElement | null) => (() => void) | undefined
  onRetryCamera: () => void
  eventCount: number
}

/**
 * Phones and tablets: the sidebar with the full MonitoringPanel is hidden,
 * so this compact strip keeps the webcam preview and status visible above the question.
 */
export function MobileMonitoringStrip({
  settings,
  cameraStatus,
  attachVideo,
  onRetryCamera,
  eventCount,
}: MobileMonitoringStripProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-2 pr-3 lg:hidden">
      {settings.webcamRequired ? (
        <div className="relative flex aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-900 text-slate-400">
          <video
            ref={attachVideo}
            autoPlay
            playsInline
            muted
            className={cameraStatus === "on" ? "size-full -scale-x-100 object-cover" : "hidden"}
            aria-label="Your webcam preview"
          />
          {cameraStatus === "starting" && <Loader2 className="size-4 animate-spin" />}
          {(cameraStatus === "blocked" || cameraStatus === "unsupported") && <CameraOff className="size-4" />}
        </div>
      ) : (
        <ShieldCheck className="ml-1 size-5 shrink-0 text-primary" />
      )}

      <div className="min-w-0 flex-1 text-xs">
        <p className="font-medium">
          {!settings.webcamRequired
            ? "Monitored exam"
            : cameraStatus === "on"
              ? "Camera on"
              : cameraStatus === "starting"
                ? "Starting camera…"
                : "Camera blocked"}
        </p>
        <p className="text-muted-foreground">
          {eventCount} {eventCount === 1 ? "event" : "events"} recorded
        </p>
      </div>

      {cameraStatus === "blocked" && (
        <Button size="sm" variant="outline" onClick={onRetryCamera}>
          <RotateCw /> Retry
        </Button>
      )}
    </div>
  )
}
