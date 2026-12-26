import { ArrowRight, CalendarDays, ClipboardCheck, FilePlus2, Radio, UserPlus } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { JoinRequestList } from "@/components/examiner/JoinRequestList"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"
import { useExaminerAttempts, useJoinRequests, useMyExams } from "@/hooks/queries/useExaminer"
import { areResultsVisible } from "@/lib/exams"
import { formatDateTime, formatRelative, toPercent } from "@/lib/format"
import { scoreOutcome } from "@/lib/results"

export function ExaminerDashboardPage() {
  const { user } = useAuth()
  const exams = useMyExams()
  const requests = useJoinRequests()
  const attempts = useExaminerAttempts()

  const live = exams.data?.filter((e) => e.status === "live") ?? []
  const scheduled = (exams.data?.filter((e) => e.status === "scheduled") ?? []).sort(
    (a, b) => new Date(a.startTime ?? 0).getTime() - new Date(b.startTime ?? 0).getTime(),
  )
  const pending = requests.data?.filter((r) => r.status === "awaiting_approval") ?? []
  // Completed exams whose results students can't see yet — a to-do for the examiner.
  const awaitingRelease = exams.data?.filter((e) => e.status === "completed" && !areResultsVisible(e)) ?? []
  const recent = attempts.data?.filter((a) => a.status !== "in_progress").slice(0, 5) ?? []

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={`Welcome, ${user?.name ?? "Examiner"}`}
        description="An overview of your examinations and students."
        actions={
          <Button asChild>
            <Link to="/examiner/exams/new">
              <FilePlus2 /> Create examination
            </Link>
          </Button>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Live now" value={exams.data ? live.length : "–"} icon={Radio} hint="Students can attempt" />
        <StatCard label="Scheduled" value={exams.data ? scheduled.length : "–"} icon={CalendarDays} hint="Published, not open yet" />
        <StatCard label="Join requests" value={requests.data ? pending.length : "–"} icon={UserPlus} hint="Awaiting your approval" />
        <StatCard
          label="Results to release"
          value={exams.data ? awaitingRelease.length : "–"}
          icon={ClipboardCheck}
          hint="Completed exams"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Join requests — the most common daily task */}
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle className="font-semibold">Pending join requests</CardTitle>
            <CardDescription>Students who entered your Exam ID.</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link to="/examiner/requests">
                  View all <ArrowRight />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {requests.isPending ? (
              <ListSkeleton rows={3} />
            ) : requests.isError ? (
              <ErrorState onRetry={() => requests.refetch()} />
            ) : (
              <JoinRequestList requests={pending.slice(0, 5)} emptyText="No requests waiting. You're all caught up." />
            )}
          </CardContent>
        </Card>

        {/* Live and upcoming */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="font-semibold">Live &amp; upcoming</CardTitle>
            <CardDescription>Your next examinations.</CardDescription>
          </CardHeader>
          <CardContent>
            {exams.isPending ? (
              <ListSkeleton rows={3} />
            ) : exams.isError ? (
              <ErrorState onRetry={() => exams.refetch()} />
            ) : live.length + scheduled.length === 0 ? (
              <EmptyState icon={CalendarDays} title="Nothing scheduled" description="Publish an exam to see it here." />
            ) : (
              <ul className="divide-y">
                {[...live, ...scheduled].slice(0, 5).map((exam) => (
                  <li key={exam.id} className="py-3 first:pt-0 last:pb-0">
                    <Link to={`/examiner/exams/${exam.id}`} className="group flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium group-hover:text-primary">{exam.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {exam.courseCode} · {exam.startTime && formatDateTime(exam.startTime)}
                        </p>
                      </div>
                      <StatusBadge status={exam.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Latest submissions */}
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Recent submissions</CardTitle>
          <CardDescription>The latest finished attempts on your exams.</CardDescription>
          <CardAction>
            <Button asChild variant="ghost" size="sm">
              <Link to="/examiner/attempts">
                View all <ArrowRight />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {attempts.isPending ? (
            <ListSkeleton rows={4} />
          ) : attempts.isError ? (
            <ErrorState onRetry={() => attempts.refetch()} />
          ) : recent.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No submissions yet" />
          ) : (
            <ul className="divide-y">
              {recent.map((attempt) => (
                <li key={attempt.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{attempt.studentName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {attempt.examTitle} · {attempt.submittedAt && formatRelative(attempt.submittedAt)}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums">
                    {attempt.score}/{attempt.totalMarks}{" "}
                    <span className="text-muted-foreground">({toPercent(attempt.score ?? 0, attempt.totalMarks)}%)</span>
                  </span>
                  <StatusBadge status={scoreOutcome(attempt)} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
