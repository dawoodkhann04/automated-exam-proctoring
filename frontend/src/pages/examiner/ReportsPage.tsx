import type { ReactNode } from "react"
import { AlertTriangle, Clock, Download, FileText, Printer, ShieldAlert, Users } from "lucide-react"
import { useSearchParams } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { DemoDataNotice } from "@/components/proctoring/DemoDataNotice"
import { EventTypeLabel } from "@/components/proctoring/EventTypeLabel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EVENT_TYPES } from "@/config/monitoring"
import { useAuth } from "@/hooks/useAuth"
import { useExaminerAttempts, useMyExams } from "@/hooks/queries/useExaminer"
import { useMonitoringEvents } from "@/hooks/queries/useMonitoring"
import { formatDateTime, toPercent } from "@/lib/format"
import {
  INTEGRITY_LABELS,
  downloadTextFile,
  eventsByAttempt,
  integrityStatus,
  severityCounts,
  toCsv,
} from "@/lib/monitoring"
import type { ExaminerExamView, MonitoringEventType } from "@/types"

/** Examination monitoring report (FR-21): one page per exam, printable and exportable. */
export function ReportsPage() {
  const { data: exams, isPending, isError, refetch } = useMyExams()
  const [params, setParams] = useSearchParams()

  const reportable = exams?.filter((e) => e.attemptCount > 0) ?? []
  const selectedId = params.get("exam") ?? reportable[0]?.id ?? ""
  const selected = reportable.find((e) => e.id === selectedId)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Monitoring reports"
        description="An integrity summary for each examination."
        actions={
          reportable.length > 0 && (
            <Select value={selectedId} onValueChange={(value) => setParams({ exam: value }, { replace: true })}>
              <SelectTrigger className="w-full sm:w-72 print:hidden" aria-label="Choose examination">
                <SelectValue placeholder="Choose an examination" />
              </SelectTrigger>
              <SelectContent>
                {reportable.map((exam) => (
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
        <ListSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !selected ? (
        <EmptyState icon={FileText} title="No reports yet" description="A report is available once students attempt an examination." />
      ) : (
        <Report exam={selected} />
      )}
    </div>
  )
}

function Report({ exam }: { exam: ExaminerExamView }) {
  const { user } = useAuth()
  const attempts = useExaminerAttempts()
  const events = useMonitoringEvents()

  if (attempts.isPending || events.isPending) return <ListSkeleton rows={6} />
  if (attempts.isError || events.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void attempts.refetch()
          void events.refetch()
        }}
      />
    )
  }

  const examAttempts = attempts.data.filter((a) => a.examId === exam.id)
  const examEvents = events.data.filter((e) => e.examId === exam.id)
  const byAttempt = eventsByAttempt(examEvents)
  const flaggedStudents = examAttempts.filter((a) => byAttempt.has(a.id)).length
  const pending = examEvents.filter((e) => e.review.status === "pending").length

  // Rows for the "events by type" table, most common first.
  const types = (Object.keys(EVENT_TYPES) as MonitoringEventType[])
    .map((type) => {
      const list = examEvents.filter((e) => e.eventType === type)
      return {
        type,
        total: list.length,
        confirmed: list.filter((e) => e.review.status === "confirmed").length,
        dismissed: list.filter((e) => e.review.status === "dismissed").length,
        pending: list.filter((e) => e.review.status === "pending").length,
      }
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)

  // Students: those with concerns first.
  const order = { confirmed_concerns: 0, needs_review: 1, no_concerns: 2 }
  const students = examAttempts
    .map((attempt) => {
      const list = byAttempt.get(attempt.id) ?? []
      return {
        attempt,
        events: list,
        counts: severityCounts(list),
        confirmed: list.filter((e) => e.review.status === "confirmed").length,
        status: integrityStatus(list),
      }
    })
    .sort((a, b) => order[a.status] - order[b.status] || b.events.length - a.events.length)

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["Student", "Registration no.", "Attempt status", "Score", "High", "Medium", "Low", "Confirmed", "Integrity status"],
      ...students.map((s) => [
        s.attempt.studentName,
        s.attempt.registrationNo,
        s.attempt.status,
        s.attempt.score === null ? "" : `${s.attempt.score}/${s.attempt.totalMarks}`,
        s.counts.high,
        s.counts.medium,
        s.counts.low,
        s.confirmed,
        INTEGRITY_LABELS[s.status].label,
      ]),
    ]
    downloadTextFile(`monitoring-report-${exam.courseCode}-${exam.id}.csv`, toCsv(rows))
  }

  return (
    <>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="outline" onClick={exportCsv}>
          <Download /> Export CSV
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer /> Print
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Meta label="Examination">
            {exam.title} ({exam.courseCode})
          </Meta>
          <Meta label="Exam window">{exam.startTime ? formatDateTime(exam.startTime) : "—"}</Meta>
          <Meta label="Examiner">{exam.examinerName}</Meta>
          <Meta label="Report generated">
            {formatDateTime(new Date().toISOString())} by {user?.name}
          </Meta>
        </CardContent>
      </Card>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Students attempted" value={examAttempts.length} icon={Users} />
        <StatCard
          label="Students flagged"
          value={flaggedStudents}
          icon={ShieldAlert}
          hint={examAttempts.length ? `${toPercent(flaggedStudents, examAttempts.length)}% of attempts` : undefined}
        />
        <StatCard label="Total events" value={examEvents.length} icon={AlertTriangle} />
        <StatCard label="Awaiting review" value={pending} icon={Clock} hint={pending ? "Report is not final yet" : "All reviewed"} />
      </section>

      <DemoDataNotice />

      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Events by type</CardTitle>
          <CardDescription>What was flagged and what you decided.</CardDescription>
        </CardHeader>
        <CardContent>
          {types.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events were flagged during this examination.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Confirmed</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Dismissed</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Pending</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {types.map((row) => (
                  <TableRow key={row.type}>
                    <TableCell className="whitespace-normal">
                      <EventTypeLabel type={row.type} severity={EVENT_TYPES[row.type].severity} />
                      <p className="mt-1 pl-9.5 text-xs text-muted-foreground sm:hidden">
                        {row.confirmed} confirmed · {row.dismissed} dismissed · {row.pending} pending
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{row.total}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{row.confirmed}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{row.dismissed}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{row.pending}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Students</CardTitle>
          <CardDescription>Students with confirmed or unreviewed events are listed first.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="hidden lg:table-cell">Attempt</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Score</TableHead>
                <TableHead className="hidden md:table-cell">Events (H / M / L)</TableHead>
                <TableHead className="hidden text-right md:table-cell">Confirmed</TableHead>
                <TableHead>Integrity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map(({ attempt, counts, confirmed, status }) => (
                <TableRow key={attempt.id}>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium">{attempt.studentName}</p>
                    <p className="text-xs text-muted-foreground">{attempt.registrationNo}</p>
                    {/* Smaller screens: summary of the hidden columns */}
                    <p className="text-xs text-muted-foreground md:hidden">
                      Events {counts.high}/{counts.medium}/{counts.low} (H/M/L) · {confirmed} confirmed
                    </p>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <StatusBadge status={attempt.status} />
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums lg:table-cell">
                    {attempt.score === null ? "—" : `${attempt.score}/${attempt.totalMarks}`}
                  </TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">
                    <span className={counts.high ? "font-medium text-destructive" : "text-muted-foreground"}>{counts.high}</span>
                    {" / "}
                    <span className={counts.medium ? "font-medium text-warning" : "text-muted-foreground"}>{counts.medium}</span>
                    {" / "}
                    <span className="text-muted-foreground">{counts.low}</span>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{confirmed}</TableCell>
                  <TableCell>
                    <Badge variant={INTEGRITY_LABELS[status].variant}>{INTEGRITY_LABELS[status].label}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        This report summarises monitoring events and examiner decisions. It is not a disciplinary decision; any
        action follows the university&apos;s own procedure.
      </p>
    </>
  )
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium">{children}</p>
    </div>
  )
}
