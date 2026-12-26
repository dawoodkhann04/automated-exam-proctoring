import { useState, type ReactNode } from "react"
import { Bell, Menu } from "lucide-react"

import { Logo } from "@/components/common/Logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { NAVIGATION } from "@/config/navigation"
import type { CurrentUser } from "@/types"

import { SidebarNav } from "./SidebarNav"
import { UserMenu } from "./UserMenu"

interface AppShellProps {
  user: CurrentUser
  children: ReactNode
}

/**
 * The frame around every logged-in page: sidebar on the left, top bar
 * with notifications and user menu, and the page content in the middle.
 *
 * - Desktop (lg and wider): the sidebar is always visible.
 * - Mobile/tablet: the sidebar is hidden and opens from a menu button.
 */
export function AppShell({ user, children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const sections = NAVIGATION[user.role]
  const roleLabel = user.role === "student" ? "Student" : "Examiner"

  return (
    <div className="min-h-svh bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex print:hidden">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <SidebarNav sections={sections} />
        </div>
      </aside>

      {/* Mobile sidebar (slides in from the left) */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-0">
          <SheetHeader className="h-16 justify-center border-b px-5">
            <SheetTitle asChild>
              <div>
                <Logo />
              </div>
            </SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-3 py-5">
            <SidebarNav sections={sections} onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Everything to the right of the sidebar */}
      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:px-6 print:hidden">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </Button>

          <Badge variant="secondary" className="hidden sm:inline-flex">
            {roleLabel} portal
          </Badge>

          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
              <Bell className="size-4" />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-primary" />
            </Button>
            <UserMenu user={user} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
