import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileSearch,
  FileText,
  History,
  LayoutDashboard,
  ListChecks,
  MonitorPlay,
  ShieldAlert,
  Trophy,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"

import type { UserRole } from "@/types"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

export interface NavSection {
  /** Optional small heading above a group of links. */
  title?: string
  items: NavItem[]
}

/**
 * Sidebar links for each role. The `href` values are the URLs the pages
 * will live at once routing is added in a later stage.
 * Profile and Settings live in the user menu (top right), not the sidebar.
 */
export const NAVIGATION: Record<UserRole, NavSection[]> = {
  student: [
    {
      items: [
        { label: "Dashboard", href: "/student", icon: LayoutDashboard },
        { label: "Available Exams", href: "/student/exams", icon: BookOpen },
        { label: "Upcoming Exams", href: "/student/upcoming", icon: CalendarDays },
        { label: "Results", href: "/student/results", icon: Trophy },
        { label: "Exam History", href: "/student/history", icon: History },
      ],
    },
  ],
  examiner: [
    {
      items: [
        { label: "Dashboard", href: "/examiner", icon: LayoutDashboard },
        { label: "Examinations", href: "/examiner/exams", icon: ClipboardList },
        { label: "Question Bank", href: "/examiner/questions", icon: ListChecks },
        { label: "Scheduling", href: "/examiner/schedule", icon: CalendarClock },
        { label: "Join Requests", href: "/examiner/requests", icon: UserPlus },
      ],
    },
    {
      title: "Proctoring",
      items: [
        { label: "Live Monitoring", href: "/examiner/monitoring", icon: MonitorPlay },
        { label: "Suspicious Activity", href: "/examiner/activity", icon: ShieldAlert },
        { label: "Evidence Review", href: "/examiner/evidence", icon: FileSearch },
        { label: "Reports", href: "/examiner/reports", icon: FileText },
      ],
    },
    {
      title: "Results",
      items: [
        { label: "Student Attempts", href: "/examiner/attempts", icon: Users },
        { label: "Exam Results", href: "/examiner/results", icon: BarChart3 },
      ],
    },
  ],
}
