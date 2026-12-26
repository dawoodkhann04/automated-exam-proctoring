import { EVENT_TYPES } from "@/config/monitoring"
import { cn } from "@/lib/utils"
import type { EventSeverity, MonitoringEventType } from "@/types"

const ICON_COLOURS: Record<EventSeverity, string> = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-warning/10 text-warning",
  low: "bg-muted text-muted-foreground",
}

/** Event icon (coloured by severity) + its name, e.g. [📱] Prohibited object. */
export function EventTypeLabel({
  type,
  severity,
  details,
  className,
}: {
  type: MonitoringEventType
  severity: EventSeverity
  /** Optional second line. */
  details?: string
  className?: string
}) {
  const info = EVENT_TYPES[type]
  const Icon = info.icon
  return (
    <div className={cn("flex min-w-0 items-start gap-2.5", className)}>
      <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", ICON_COLOURS[severity])}>
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{info.label}</p>
        {details && <p className="text-xs text-muted-foreground">{details}</p>}
      </div>
    </div>
  )
}
