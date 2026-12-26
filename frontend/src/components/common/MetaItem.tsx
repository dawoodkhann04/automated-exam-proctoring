import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** A small icon + text pair, e.g. 🕒 "60 min" — used for exam details. */
export function MetaItem({ icon: Icon, children, className }: { icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-muted-foreground", className)}>
      <Icon className="size-4 shrink-0" />
      {children}
    </span>
  )
}
