import { ShieldCheck } from "lucide-react"

import { APP_NAME, APP_TAGLINE } from "@/config/app"
import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  /** "inverted" = white logo for use on the blue panel of the login pages. */
  variant?: "default" | "inverted"
}

/** App logo + name. Used in the sidebar and on the login pages. */
export function Logo({ className, variant = "default" }: LogoProps) {
  const inverted = variant === "inverted"

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          inverted ? "bg-white/15 text-white" : "bg-primary text-primary-foreground",
        )}
      >
        <ShieldCheck className="size-4" />
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold">{APP_NAME}</p>
        <p className={cn("text-xs", inverted ? "text-white/70" : "text-muted-foreground")}>{APP_TAGLINE}</p>
      </div>
    </div>
  )
}
