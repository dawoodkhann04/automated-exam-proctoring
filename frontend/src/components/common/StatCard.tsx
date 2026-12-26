import type { LucideIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"

interface StatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  /** Small helper text under the number, e.g. "2 this week". */
  hint?: string
}

/**
 * A small summary tile used on dashboards (e.g. "Upcoming exams: 3").
 * On phones the tiles sit two per row, so they're tighter and the
 * decorative icon is hidden to leave room for the number.
 */
export function StatCard({ label, value, icon: Icon, hint }: StatCardProps) {
  return (
    <Card className="[--card-spacing:--spacing(3)] sm:[--card-spacing:--spacing(4)]">
      <CardContent className="flex items-start justify-between gap-2 sm:gap-4">
        <div className="min-w-0 space-y-0.5 sm:space-y-1">
          <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
          <p className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className="hidden size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground sm:flex">
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  )
}
