import { Outlet } from "react-router"
import { Eye, ScanFace, UserCheck } from "lucide-react"

import { Logo } from "@/components/common/Logo"
import { NavigationProgress } from "@/components/common/NavigationProgress"

const FEATURES = [
  {
    icon: UserCheck,
    title: "Verified exam access",
    text: "Only authorised students can join an examination.",
  },
  {
    icon: ScanFace,
    title: "Computer-vision monitoring",
    text: "Exam sessions are monitored for suspicious activity.",
  },
  {
    icon: Eye,
    title: "Human review",
    text: "Examiners review every flagged event. No automatic penalties.",
  },
]

/**
 * Shared frame for the login and register pages.
 * Left: blue information panel (hidden on small screens).
 * Right: the form. <Outlet /> is where React Router puts the current page.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        {/* Soft decorative circles */}
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-white/5" />

        <Logo variant="inverted" className="relative" />

        <div className="relative max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight">Fair online examinations, monitored with care.</h2>
            <p className="text-primary-foreground/75">
              Create, take and review examinations in one place, with integrity monitoring built in.
            </p>
          </div>
          <ul className="space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-4" />
                </div>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-primary-foreground/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/60">Final Year Project · Automated Exam Proctoring System</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <Logo className="mb-8 lg:hidden" />
        <div className="w-full max-w-md">
          <NavigationProgress />
          <Outlet />
        </div>
      </main>
    </div>
  )
}
