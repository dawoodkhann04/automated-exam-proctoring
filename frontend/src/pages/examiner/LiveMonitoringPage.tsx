import { Activity, AlertTriangle, ArrowRight, CheckCircle2, MonitorPlay, RefreshCw, Users, VideoOff } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton, ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EventTypeLabel } from "@/components/proctoring/EventTypeLabel"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useExaminerAttempts, useMyExams } from "@/hooks/queries/useExaminer"
import { useMonitoringEvents } from "@/hooks/queries/useMonitoring"
import { formatRelative, formatTime } from "@/lib/format"
import { eventsByAttempt, highestSeverity } from "@/lib/monitoring"
import { cn } from "@/lib/utils"
import type { ExamAttempt, ExaminerExamView, MonitoringEvent } from "@/types"

/**
 * Live Monitoring: who is writing a live exam right now, and what has been
 * flagged. Refreshes every 10 seconds (WebSockets later, roadmap Iteration 2).
 */
export function LiveMonitoringPage() {
  const { data: exams, isPending, isError, refetch } = useMyExams()
  const [params, setParams] = useSearchParams()

  const live = exams?.filter((e) => e.status === "live") ?? []
  const selectedId = params.get("exam") ?? live[0]?.id ?? ""
  const selected = live.find((e) => e.id === selectedId)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Live monitoring"
        description="Students writing your examinations right now."
        actions={
          live.length > 1 && (
            <Select value={selectedId} onValueChange={(value) => setParams({ exam: value }, { replace: true })}>
              <SelectTrigger className="w-full sm:w-72" aria-label="Choose live examination">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {live.map((exam) => (
                  <SelectItem key={exam.id} value={exam.id}>
                    {exam.courseCode} · {exam.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />

      {isPending ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !selected ? (
        <EmptyState
          icon={MonitorPlay}
          title="No examination is live right now"
          description="When one of your examinations opens, its students appear here."
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/examiner/schedule">View schedule</Link>
            </Button>
          }
        />
      ) : (
        <LiveExam exam={selected} />
      )}
    </div>
  )
}

function LiveExam({ exam }: { exam: ExaminerExamView }) {
  const attempts = useExaminerAttempts({ live: true })
  const events = useMonitoringEvents({ live: true })

  const examAttempts = attempts.data?.filter((a) => a.examId === exam.id) ?? []
  const writing = examAttempts.filter((a) => a.status === "in_progress")
  const finished = examAttempts.filter((a) => a.status !== "in_progress")
  const examEvents = events.data?.filter((e) => e.examId === exam.id) ?? []
  const byAttempt = eventsByAttempt(examEvents)
  const pending = examEvents.filter((e) => e.review.status === "pending")

  const lastUpdated = Math.max(attempts.dataUpdatedAt, events.dataUpdatedAt)
  const refreshing = attempts.isFetching || events.isFetching

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <StatusBadge status="live" />
          {exam.courseCode} · {exam.title} · closes {exam.endTime && formatTime(exam.endTime)}
        </span>
        <span className="flex items-center gap-2">
          {lastUpdated > 0 && <>Updated {new Date(lastUpdated).toLocaleTimeString()}</>}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              void attempts.refetch()
              void events.refetch()
            }}
            aria-label="Refresh now"
          >
            <RefreshCw className={cn(refreshing && "animate-spin")} />
          </Button>
        </span>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Writing now" value={attempts.data ? writing.length : "–"} icon={Activity} />
        <StatCard
          label="Finished"
          value={attempts.data ? finished.length : "–"}
          icon={CheckCircle2}
          hint={`${exam.approvedStudentCount} approved students`}
        />
        <StatCard label="Events flagged" value={events.data ? examEvents.length : "–"} icon={AlertTriangle} />
        <StatCard
          label="Awaiting review"
          value={events.data ? pending.length : "–"}
          icon={Users}
          hint={events.data ? `${pending.filter((e) => e.severity === "high").length} high severity` : undefined}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        {/* Student tiles */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Students in the exam</h2>
          {attempts.isPending ? (
            <CardGridSkeleton count={2} className="md:grid-cols-2 xl:grid-cols-2" />
          ) : attempts.isError ? (
            <ErrorState onRetry={() => attempts.refetch()} />
          ) : writing.length === 0 ? (
            <EmptyState icon={Users} title="Nobody is writing right now" />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {writing.map((attempt) => (
                <StudentTile key={attempt.id} attempt={attempt} events={byAttempt.get(attempt.id) ?? []} />
              ))}
            </div>
          )}

          {finished.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="font-semibold">Finished</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {finished.map((a) => {
                    const count = byAttempt.get(a.id)?.length ?? 0
                    return (
                      <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{a.studentName}</p>
                          <p className="text-xs text-muted-foreground">
                            {a.registrationNo} · {a.submittedAt && `submitted ${formatRelative(a.submittedAt)}`}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {count} {count === 1 ? "event" : "events"}
                        </span>
                        <StatusBadge status={a.status} />
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Event feed */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="font-semibold">Latest events</CardTitle>
            <CardDescription>Newest first. Select one to review it.</CardDescription>
          </CardHeader>
          <CardContent>
            {events.isPending ? (
              <ListSkeleton rows={4} />
            ) : examEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events so far.</p>
            ) : (
              <ul className="space-y-1">
                {examEvents.slice(0, 8).map((event) => (
                  <li key={event.id}>
                    <Link
                      to={`/examiner/evidence/${event.id}`}
                      className="-mx-2 flex items-start gap-2 rounded-md px-2 py-2 hover:bg-muted"
                    >
                      <EventTypeLabel type={event.eventType} severity={event.severity} details={event.studentName} className="flex-1" />
                      <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(event.timestamp)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
              <Link to={`/examiner/activity?exam=${exam.id}`}>
                All events for this exam <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

const TILE_BORDER = { high: "border-destructive/50", medium: "border-warning/50", low: "" } as const

function StudentTile({ attempt, events }: { attempt: ExamAttempt; events: MonitoringEvent[] }) {
  const pending = events.filter((e) => e.review.status === "pending")
  const worst = highestSeverity(pending)
  const latest = events[0] // events are newest first
  const progress = attempt.totalQuestions ? Math.round((attempt.answeredCount / attempt.totalQuestions) * 100) : 0

  return (
    <Card className={cn("gap-3 py-4", worst && TILE_BORDER[worst])}>
      <CardContent className="space-y-3 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{attempt.studentName}</p>
            <p className="text-xs text-muted-foreground">{attempt.registrationNo}</p>
          </div>
          {worst ? <StatusBadge status={worst} /> : <span className="text-xs text-success">No flags</span>}
        </div>

        {/* Camera feed slot: real video arrives with the CV service (Iteration 2) */}
        <div className="flex aspect-video flex-col items-center justify-center gap-1.5 rounded-md bg-slate-900 text-slate-400">
          <VideoOff className="size-5" />
          <p className="px-4 text-center text-[11px]">Live feed available when the CV service is connected</p>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              {attempt.answeredCount}/{attempt.totalQuestions} answered
            </span>
            <span>Started {formatRelative(attempt.startedAt)}</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <p className="min-w-0 truncate text-xs text-muted-foreground">
            {latest ? (
              <>
                Last: <span className="text-foreground">{latest.details}</span>
              </>
            ) : (
              "No events recorded"
            )}
          </p>
          {events.length > 0 && (
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link to={`/examiner/activity?attempt=${attempt.id}`}>
                {events.length} {events.length === 1 ? "event" : "events"}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
