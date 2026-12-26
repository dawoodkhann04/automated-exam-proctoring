import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock, Trophy } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton, ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ExamCard } from "@/components/student/ExamCard"
import { JoinExamDialog } from "@/components/student/JoinExamDialog"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"
import { useAttempts, useAvailableExams, useUpcomingExams } from "@/hooks/queries/useStudentExams"
import { formatDate, formatDateTime, formatRelative, toPercent } from "@/lib/format"
import { averagePercent, getOutcome, releasedAttempts } from "@/lib/results"

/** "Good morning" / "Good afternoon" / "Good evening" based on the clock. */
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

export function StudentDashboardPage() {
  const { user } = useAuth()
  const available = useAvailableExams()
  const upcoming = useUpcomingExams()
  const attempts = useAttempts()

  const firstName = user?.name.split(" ")[0] ?? "there"
  const average = attempts.data ? averagePercent(attempts.data) : null
  const recentResults = attempts.data ? releasedAttempts(attempts.data).slice(0, 4) : []

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description="Here's what's happening with your examinations."
        actions={<JoinExamDialog />}
      />

      {/* Summary numbers. "–" is shown while loading. */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Available now" value={available.data?.length ?? "–"} icon={BookOpen} hint="Ready to start" />
        <StatCard
          label="Upcoming"
          value={upcoming.data?.length ?? "–"}
          icon={CalendarDays}
          hint={
            !upcoming.data
              ? undefined // still loading
              : upcoming.data[0]
                ? `Next: ${formatDate(upcoming.data[0].startTime)}`
                : "Nothing scheduled"
          }
        />
        <StatCard label="Completed" value={attempts.data?.length ?? "–"} icon={CheckCircle2} hint="All attempts" />
        <StatCard
          label="Average score"
          value={average === null ? "–" : `${average}%`}
          icon={Trophy}
          hint="Released results only"
        />
      </section>

      {/* Exams open right now */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Available now</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/student/exams">
              View all <ArrowRight />
            </Link>
          </Button>
        </div>
        {available.isPending ? (
          <CardGridSkeleton count={3} />
        ) : available.isError ? (
          <ErrorState onRetry={() => available.refetch()} />
        ) : available.data.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No exams open right now"
            description="When an examination you're approved for opens, it will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {available.data.slice(0, 3).map((exam) => (
              <ExamCard key={exam.id} exam={exam} variant="available" />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming list */}
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Upcoming examinations</CardTitle>
            <CardDescription>Scheduled exams you have requested.</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link to="/student/upcoming">View all</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {upcoming.isPending ? (
              <ListSkeleton rows={3} />
            ) : upcoming.isError ? (
              <ErrorState onRetry={() => upcoming.refetch()} />
            ) : upcoming.data.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No upcoming examinations.</p>
            ) : (
              <ul className="divide-y">
                {upcoming.data.slice(0, 4).map((exam) => (
                  <li key={exam.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <Clock className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{exam.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(exam.startTime)} · {formatRelative(exam.startTime)}
                      </p>
                    </div>
                    {exam.accessStatus === "awaiting_approval" && <StatusBadge status="awaiting_approval" />}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent results */}
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Recent results</CardTitle>
            <CardDescription>Marks released by your examiners.</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link to="/student/results">View all</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {attempts.isPending ? (
              <ListSkeleton rows={3} />
            ) : attempts.isError ? (
              <ErrorState onRetry={() => attempts.refetch()} />
            ) : recentResults.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No results released yet.</p>
            ) : (
              <ul className="divide-y">
                {recentResults.map((attempt) => (
                  <li key={attempt.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/student/results/${attempt.id}`}
                      className="flex items-center gap-3 rounded-md hover:text-primary"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{attempt.examTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {attempt.courseCode} · {attempt.submittedAt ? formatDate(attempt.submittedAt) : "—"}
                        </p>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">
                        {toPercent(attempt.score ?? 0, attempt.totalMarks)}%
                      </span>
                      <StatusBadge status={getOutcome(attempt)} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
