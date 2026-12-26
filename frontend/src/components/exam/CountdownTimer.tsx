import { Clock } from "lucide-react"

import { formatCountdown } from "@/hooks/useCountdown"
import { cn } from "@/lib/utils"

const WARNING_SECONDS = 5 * 60 // last 5 minutes: amber
const DANGER_SECONDS = 60 // last minute: red and pulsing

/** The time-left pill in the exam header. Changes colour as time runs out. */
export function CountdownTimer({ secondsLeft }: { secondsLeft: number }) {
  const danger = secondsLeft <= DANGER_SECONDS
  const warning = !danger && secondsLeft <= WARNING_SECONDS

  return (
    <div
      role="timer"
      aria-label={`Time remaining: ${formatCountdown(secondsLeft)}`}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums transition-colors",
        danger && "animate-pulse border-destructive/30 bg-destructive/10 text-destructive",
        warning && "border-warning/30 bg-warning/10 text-warning",
        !danger && !warning && "bg-card text-foreground",
      )}
    >
      <Clock className="size-4" />
      {formatCountdown(secondsLeft)}
    </div>
  )
}
