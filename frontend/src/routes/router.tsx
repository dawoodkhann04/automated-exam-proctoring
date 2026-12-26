import { createBrowserRouter, Outlet } from "react-router"

import { AuthLayout } from "@/layouts/AuthLayout"
import { PortalLayout } from "@/layouts/PortalLayout"
import { LoginPage } from "@/pages/auth/LoginPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { PortalNotFoundPage } from "@/pages/PortalNotFoundPage"

import { GuestOnly, HomeRedirect } from "./GuestOnly"
import { RequireRole } from "./RequireRole"

/**
 * The map of URL → page for the whole app.
 *
 * Routes can be nested: a "layout" route (e.g. AuthLayout) draws the shared
 * frame, and its `children` are drawn inside it where <Outlet /> is.
 *
 * CODE SPLITTING: most pages use `lazy`, so their code is downloaded only
 * the first time someone opens them. A student never downloads the examiner
 * pages, and the first screen (login) loads faster. While a page's code is
 * loading, the current page stays on screen and a thin bar shows at the top.
 * Layouts, login and the 404 pages are small, so they load straight away.
 */
export const router = createBrowserRouter([
  { path: "/", element: <HomeRedirect /> },

  // Login & register (only when logged out)
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", lazy: () => import("@/pages/auth/RegisterPage").then((m) => ({ Component: m.RegisterPage })) },
        ],
      },
    ],
  },

  // Student portal. Child paths are relative: "exams" means "/student/exams".
  {
    path: "/student",
    element: <PortalLayout role="student" />,
    children: [
      { index: true, lazy: () => import("@/pages/student/StudentDashboardPage").then((m) => ({ Component: m.StudentDashboardPage })) },
      { path: "exams", lazy: () => import("@/pages/student/AvailableExamsPage").then((m) => ({ Component: m.AvailableExamsPage })) },
      { path: "exams/:examId", lazy: () => import("@/pages/student/ExamInstructionsPage").then((m) => ({ Component: m.ExamInstructionsPage })) },
      {
        path: "attempts/:attemptId/submitted",
        lazy: () => import("@/pages/student/SubmissionConfirmationPage").then((m) => ({ Component: m.SubmissionConfirmationPage })),
      },
      { path: "upcoming", lazy: () => import("@/pages/student/UpcomingExamsPage").then((m) => ({ Component: m.UpcomingExamsPage })) },
      { path: "results", lazy: () => import("@/pages/student/ResultsPage").then((m) => ({ Component: m.ResultsPage })) },
      { path: "results/:attemptId", lazy: () => import("@/pages/student/ResultDetailPage").then((m) => ({ Component: m.ResultDetailPage })) },
      { path: "history", lazy: () => import("@/pages/student/ExamHistoryPage").then((m) => ({ Component: m.ExamHistoryPage })) },
      { path: "profile", lazy: () => import("@/pages/account/ProfilePage").then((m) => ({ Component: m.ProfilePage })) },
      { path: "settings", lazy: () => import("@/pages/account/SettingsPage").then((m) => ({ Component: m.SettingsPage })) },
      { path: "*", element: <PortalNotFoundPage /> },
    ],
  },

  // The exam itself: full screen, no sidebar, so students can concentrate.
  // React Router picks this over "/student/*" because it is more specific.
  {
    path: "/student/exams/:examId/take",
    element: (
      <RequireRole role="student">
        <Outlet />
      </RequireRole>
    ),
    children: [
      { index: true, lazy: () => import("@/pages/student/ExamTakingPage").then((m) => ({ Component: m.ExamTakingPage })) },
    ],
  },

  // Examiner portal.
  {
    path: "/examiner",
    element: <PortalLayout role="examiner" />,
    children: [
      { index: true, lazy: () => import("@/pages/examiner/ExaminerDashboardPage").then((m) => ({ Component: m.ExaminerDashboardPage })) },
      { path: "exams", lazy: () => import("@/pages/examiner/ManageExamsPage").then((m) => ({ Component: m.ManageExamsPage })) },
      { path: "exams/new", lazy: () => import("@/pages/examiner/CreateExamPage").then((m) => ({ Component: m.CreateExamPage })) },
      { path: "exams/:examId", lazy: () => import("@/pages/examiner/ExamDetailPage").then((m) => ({ Component: m.ExamDetailPage })) },
      { path: "exams/:examId/edit", lazy: () => import("@/pages/examiner/EditExamPage").then((m) => ({ Component: m.EditExamPage })) },
      {
        path: "exams/:examId/questions",
        lazy: () => import("@/pages/examiner/QuestionManagementPage").then((m) => ({ Component: m.QuestionManagementPage })),
      },
      { path: "questions", lazy: () => import("@/pages/examiner/QuestionBankPage").then((m) => ({ Component: m.QuestionBankPage })) },
      { path: "schedule", lazy: () => import("@/pages/examiner/SchedulingPage").then((m) => ({ Component: m.SchedulingPage })) },
      { path: "requests", lazy: () => import("@/pages/examiner/JoinRequestsPage").then((m) => ({ Component: m.JoinRequestsPage })) },
      { path: "attempts", lazy: () => import("@/pages/examiner/StudentAttemptsPage").then((m) => ({ Component: m.StudentAttemptsPage })) },
      { path: "results", lazy: () => import("@/pages/examiner/ExamResultsPage").then((m) => ({ Component: m.ExamResultsPage })) },
      { path: "profile", lazy: () => import("@/pages/account/ProfilePage").then((m) => ({ Component: m.ProfilePage })) },
      { path: "settings", lazy: () => import("@/pages/account/SettingsPage").then((m) => ({ Component: m.SettingsPage })) },
      // Proctoring
      { path: "monitoring", lazy: () => import("@/pages/examiner/LiveMonitoringPage").then((m) => ({ Component: m.LiveMonitoringPage })) },
      { path: "activity", lazy: () => import("@/pages/examiner/SuspiciousActivityPage").then((m) => ({ Component: m.SuspiciousActivityPage })) },
      { path: "evidence", lazy: () => import("@/pages/examiner/EvidenceReviewPage").then((m) => ({ Component: m.EvidenceReviewPage })) },
      { path: "evidence/:eventId", lazy: () => import("@/pages/examiner/EvidenceDetailPage").then((m) => ({ Component: m.EvidenceDetailPage })) },
      { path: "reports", lazy: () => import("@/pages/examiner/ReportsPage").then((m) => ({ Component: m.ReportsPage })) },
      { path: "*", element: <PortalNotFoundPage /> },
    ],
  },

  // TEMPORARY: Stage 1 component preview (kept for reference; loads only if opened).
  { path: "/design-system", lazy: () => import("@/pages/DesignSystemPage").then((m) => ({ Component: m.DesignSystemPage })) },

  { path: "*", element: <NotFoundPage /> },
])
