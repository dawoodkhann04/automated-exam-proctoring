import { useState } from "react"
import { CalendarClock, CalendarDays, CalendarX2 } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ScheduleDialog } from "@/components/examiner/ScheduleDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useMyExams } from "@/hooks/queries/useExaminer"
import { isExamEditable } from "@/lib/exams"
import { formatDate, formatDuration, formatTime } from "@/lib/format"
import type { ExaminerExamView } from "@/types"

/** Exam timetable: unscheduled drafts first, then everything in date order. */
export function SchedulingPage() {
  const { data: exams, isPending, isError, refetch } = useMyExams()
  const [selected, setSelected] = useState<ExaminerExamView | null>(null)

  const unscheduled = exams?.filter((e) => !e.startTime) ?? []
  const timeline = (exams?.filter((e) => e.startTime && e.status !== "completed") ?? []).sort(
    (a, b) => new Date(a.startTime!).getTime() - new Date(b.startTime!).getTime(),
  )

  // Group the timeline by day, e.g. "Mon, 12 Jan 2027" → [exams].
  const byDay = new Map<string, ExaminerExamView[]>()
  for (const exam of timeline) {
    const day = formatDate(exam.startTime!)
    byDay.set(day, [...(byDay.get(day) ?? []), exam])
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Scheduling" description="Set when each examination opens and closes." />

      {isPending ? (
        <ListSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          {unscheduled.length > 0 && (
            <Card className="border-warning/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-semibold">
                  <CalendarX2 className="size-4 text-warning" /> Not scheduled yet
                </CardTitle>
                <CardDescription>These drafts need a schedule before they can be published.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {unscheduled.map((exam) => (
                    <ExamRow key={exam.id} exam={exam} onSchedule={() => setSelected(exam)} />
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {byDay.size === 0 ? (
            <EmptyState icon={CalendarDays} title="No upcoming examinations" description="Scheduled and live exams appear here." />
          ) : (
            [...byDay.entries()].map(([day, dayExams]) => (
              <section key={day} className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground">{day}</h2>
                <Card>
                  <CardContent>
                    <ul className="divide-y">
                      {dayExams.map((exam) => (
                        <ExamRow key={exam.id} exam={exam} onSchedule={() => setSelected(exam)} />
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </section>
            ))
          )}
        </>
      )}

      {selected && (
        <ScheduleDialog exam={selected} open onOpenChange={(open) => !open && setSelected(null)} />
      )}
    </div>
  )
}

function ExamRow({ exam, onSchedule }: { exam: ExaminerExamView; onSchedule: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
      <div className="w-28 shrink-0 text-sm tabular-nums">
        {exam.startTime && exam.endTime ? (
          <>
            <p className="font-medium">{formatTime(exam.startTime)}</p>
            <p className="text-xs text-muted-foreground">to {formatTime(exam.endTime)}</p>
          </>
        ) : (
          <p className="text-muted-foreground">—</p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Link to={`/examiner/exams/${exam.id}`} className="font-medium hover:text-primary">
          {exam.title}
        </Link>
        <p className="text-xs text-muted-foreground">
          {exam.courseCode} · {formatDuration(exam.durationMinutes)} · {exam.approvedStudentCount} students
        </p>
      </div>
      <StatusBadge status={exam.status} />
      {isExamEditable(exam) && (
        <Button variant="outline" size="sm" onClick={onSchedule}>
          <CalendarClock /> {exam.startTime ? "Reschedule" : "Schedule"}
        </Button>
      )}
    </li>
  )
}
