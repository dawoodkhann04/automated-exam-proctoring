import { ImageOff } from "lucide-react"

import { EVENT_TYPES } from "@/config/monitoring"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { MonitoringEvent } from "@/types"

/**
 * Where the snapshot evidence for an event is shown (FR-18).
 *
 * There are no real images yet: snapshots will be captured by the CV service
 * (Iteration 2) and loaded from `evidencePath`. Until then we show an honest
 * placeholder instead of a fake picture.
 */
export function EvidenceSnapshot({ event, compact = false }: { event: MonitoringEvent; compact?: boolean }) {
  const info = EVENT_TYPES[event.eventType]
  const Icon = info.icon

  if (!event.evidencePath) {
    return (
      <div
        className={cn(
          "flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 p-4 text-center",
          compact && "gap-1 p-2",
        )}
      >
        <ImageOff className="size-5 text-muted-foreground" />
        {!compact && (
          <p className="max-w-xs text-xs text-muted-foreground">
            No snapshot — this event was recorded by the browser, not the camera.
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="relative flex aspect-video flex-col items-center justify-center gap-2 overflow-hidden rounded-lg bg-slate-900 p-4 text-center text-slate-300">
      <Icon className={compact ? "size-5" : "size-8"} />
      {!compact && (
        <>
          <p className="text-sm font-medium text-slate-100">Snapshot placeholder</p>
          <p className="max-w-sm text-xs text-slate-400">
            The real image will be captured by the computer-vision service and loaded from{" "}
            <span className="font-mono break-all">{event.evidencePath}</span>
          </p>
        </>
      )}
      {/* Timestamp overlay, like a real camera frame */}
      <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
        {compact ? new Date(event.timestamp).toLocaleTimeString() : formatDateTime(event.timestamp)}
      </span>
      {event.isDemo && (
        <span className="absolute top-2 right-2 rounded bg-warning px-1.5 py-0.5 text-[10px] font-semibold text-black">
          DEMO
        </span>
      )}
    </div>
  )
}
