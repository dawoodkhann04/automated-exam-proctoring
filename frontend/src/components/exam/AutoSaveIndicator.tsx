import { CloudAlert, CloudCheck, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { SaveStatus } from "@/hooks/exam/useExamAttempt"
import { formatTime } from "@/lib/format"

interface AutoSaveIndicatorProps {
  status: SaveStatus
  lastSavedAt: Date | null
  onRetry: () => void
}

/** Small status text: "Saving…", "All answers saved · 10:42", or an error with Retry. */
export function AutoSaveIndicator({ status, lastSavedAt, onRetry }: AutoSaveIndicatorProps) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
        <Loader2 className="size-3.5 animate-spin" /> Saving…
      </span>
    )
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-destructive" aria-live="assertive">
        <CloudAlert className="size-3.5" /> Not saved
        <Button variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onRetry}>
          Retry
        </Button>
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
      <CloudCheck className="size-3.5 text-success" />
      {status === "saved" && lastSavedAt
        ? `All answers saved · ${formatTime(lastSavedAt.toISOString())}`
        : "Answers save automatically"}
    </span>
  )
}
