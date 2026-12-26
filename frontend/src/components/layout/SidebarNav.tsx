import { NavLink } from "react-router"

import type { NavSection } from "@/config/navigation"
import { cn } from "@/lib/utils"

interface SidebarNavProps {
  sections: NavSection[]
  /** Called after a link is clicked (used to close the mobile menu). */
  onNavigate?: () => void
}

/** "/student" and "/examiner" are dashboards: only highlight them on an exact match. */
function isDashboardLink(href: string) {
  return href.split("/").filter(Boolean).length === 1
}

/**
 * The list of sidebar links. Used twice: in the desktop sidebar and inside
 * the slide-out menu on mobile, so both always show the same links.
 *
 * <NavLink> changes the page without reloading and tells us whether its
 * link is the current page (`isActive`), so we can highlight it.
 */
export function SidebarNav({ sections, onNavigate }: SidebarNavProps) {
  return (
    <nav className="flex flex-col gap-6">
      {sections.map((section, index) => (
        <div key={section.title ?? index} className="flex flex-col gap-1">
          {section.title && (
            <p className="px-3 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {section.title}
            </p>
          )}
          {section.items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.href}
                to={item.href}
                end={isDashboardLink(item.href)}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <Icon className="size-4 shrink-0" />
                {item.label}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
