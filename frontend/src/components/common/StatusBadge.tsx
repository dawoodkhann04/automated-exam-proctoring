import { Badge } from "@/components/ui/badge"
import type { StatusValue } from "@/types"

type BadgeVariant = "default" | "secondary" | "outline" | "destructive" | "success" | "warning" | "info"

/**
 * One lookup table for every status in the app, so "Published" or
 * "High" always looks the same on every screen.
 */
const STATUS_STYLES: Record<StatusValue, { label: string; variant: BadgeVariant }> = {
  // Exam status
  draft: { label: "Draft", variant: "outline" },
  scheduled: { label: "Scheduled", variant: "secondary" },
  published: { label: "Published", variant: "info" },
  live: { label: "Live", variant: "success" },
  completed: { label: "Completed", variant: "outline" },

  // Attempt status
  not_started: { label: "Not started", variant: "outline" },
  in_progress: { label: "In progress", variant: "info" },
  submitted: { label: "Submitted", variant: "success" },
  auto_submitted: { label: "Auto-submitted", variant: "warning" },

  // Monitoring event severity
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "warning" },
  high: { label: "High", variant: "destructive" },

  // Examiner review status
  pending: { label: "Pending review", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "destructive" },
  dismissed: { label: "Dismissed", variant: "outline" },

  // Join request (exam access) status
  awaiting_approval: { label: "Awaiting approval", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },

  // Result outcome
  passed: { label: "Passed", variant: "success" },
  failed: { label: "Failed", variant: "destructive" },
  result_pending: { label: "Result pending", variant: "secondary" },
}

interface StatusBadgeProps {
  status: StatusValue
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { label, variant } = STATUS_STYLES[status]

  return (
    <Badge variant={variant} className={className}>
      {/* `live` gets a small pulsing dot so ongoing exams stand out */}
      {status === "live" && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
      {label}
    </Badge>
  )
}
