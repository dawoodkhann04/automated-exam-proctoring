import { AlertTriangle, CheckCircle2, Clock, Search, ShieldAlert, X } from "lucide-react"
import { Link, useSearchParams } from "react-router"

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
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SOURCE_LABELS } from "@/config/monitoring"
import { useMyExams } from "@/hooks/queries/useExaminer"
import { useMonitoringEvents } from "@/hooks/queries/useMonitoring"
import { formatDate, formatDateTime, formatTime } from "@/lib/format"

const SEVERITY_FILTERS = [
  { value: "all", label: "All severities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
]

const REVIEW_FILTERS = [
  { value: "all", label: "All reviews" },
  { value: "pending", label: "Pending review" },
  { value: "confirmed", label: "Confirmed" },
  { value: "dismissed", label: "Dismissed" },
]

/**
 * Every flagged event on the examiner's exams (FR-17), with filters.
 * Filters live in the URL so other pages can link here pre-filtered.
 */
export function SuspiciousActivityPage() {
  const { data: events, isPending, isError, refetch } = useMonitoringEvents({ live: true })
  const { data: exams } = useMyExams()
  const [params, setParams] = useSearchParams()

  const examId = params.get("exam") ?? "all"
  const severity = params.get("severity") ?? "all"
  const review = params.get("review") ?? "all"
  const attemptId = params.get("attempt")
  const search = params.get("q") ?? ""

  function setParam(key: string, value: string | null, empty = "all") {
    const next = new URLSearchParams(params)
    if (value === null || value === empty) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const term = search.trim().toLowerCase()
  const visible = (events ?? []).filter(
    (e) =>
      (examId === "all" || e.examId === examId) &&
      (severity === "all" || e.severity === severity) &&
      (review === "all" || e.review.status === review) &&
      (!attemptId || e.attemptId === attemptId) &&
      (term === "" || e.studentName.toLowerCase().includes(term) || e.registrationNo.toLowerCase().includes(term)),
  )
  const attemptStudent = attemptId ? events?.find((e) => e.attemptId === attemptId)?.studentName : null

  const all = events ?? []
  const pendingCount = all.filter((e) => e.review.status === "pending").length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Suspicious activity" description="Events flagged during your examinations, for you to review." />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total events" value={events ? all.length : "–"} icon={ShieldAlert} />
        <StatCard
          label="High severity"
          value={events ? all.filter((e) => e.severity === "high").length : "–"}
          icon={AlertTriangle}
        />
        <StatCard label="Awaiting review" value={events ? pendingCount : "–"} icon={Clock} />
        <StatCard
          label="Confirmed"
          value={events ? all.filter((e) => e.review.status === "confirmed").length : "–"}
          icon={CheckCircle2}
        />
      </section>

      <DemoDataNotice />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_180px_180px_260px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setParam("q", e.target.value, "")}
            placeholder="Search student or registration no."
            className="pl-8"
            aria-label="Search students"
          />
        </div>
        <Select value={severity} onValueChange={(value) => setParam("severity", value)}>
          <SelectTrigger className="w-full" aria-label="Filter by severity">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SEVERITY_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={review} onValueChange={(value) => setParam("review", value)}>
          <SelectTrigger className="w-full" aria-label="Filter by review status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REVIEW_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={examId} onValueChange={(value) => setParam("exam", value)}>
          <SelectTrigger className="w-full" aria-label="Filter by examination">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All examinations</SelectItem>
            {exams
              ?.filter((e) => e.published)
              .map((exam) => (
                <SelectItem key={exam.id} value={exam.id}>
                  {exam.courseCode} · {exam.title}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {attemptId && (
        <Badge variant="secondary" className="h-7 w-fit gap-1.5 pr-1 pl-2.5">
          Only {attemptStudent ?? "one student"}&apos;s attempt
          <button
            type="button"
            onClick={() => setParam("attempt", null)}
            className="rounded-sm p-0.5 hover:bg-background"
            aria-label="Show all students"
          >
            <X className="size-3.5" />
          </button>
        </Badge>
      )}

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={6} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={all.length === 0 ? ShieldAlert : Search}
              title={all.length === 0 ? "No events recorded" : "No matching events"}
              description={all.length === 0 ? "Flagged events from your examinations appear here." : "Try other filters."}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="hidden lg:table-cell">Time</TableHead>
                  <TableHead className="hidden lg:table-cell">Student</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead className="hidden sm:table-cell">Severity</TableHead>
                  <TableHead className="hidden md:table-cell">Review</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="hidden lg:table-cell">
                      <p>{formatDate(event.timestamp)}</p>
                      <p className="text-xs text-muted-foreground">{formatTime(event.timestamp)}</p>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <p className="font-medium">{event.studentName}</p>
                      <p className="text-xs text-muted-foreground">{event.examTitle}</p>
                    </TableCell>
                    <TableCell className="whitespace-normal lg:min-w-64">
                      <EventTypeLabel type={event.eventType} severity={event.severity} details={event.details} />
                      <p className="mt-1 pl-9.5 text-xs text-muted-foreground">
                        {SOURCE_LABELS[event.source]}
                        {event.isDemo && (
                          <Badge variant="outline" className="ml-1.5 text-[10px]">
                            DEMO
                          </Badge>
                        )}
                      </p>
                      {/* Phones: who, when and the review state, under the event */}
                      <div className="mt-1.5 space-y-1 pl-9.5 lg:hidden">
                        <p className="text-xs">
                          <span className="font-medium">{event.studentName} · </span>
                          <span className="text-muted-foreground">{formatDateTime(event.timestamp)}</span>
                        </p>
                        <div className="flex flex-wrap gap-1 md:hidden">
                          <span className="sm:hidden">
                            <StatusBadge status={event.severity} />
                          </span>
                          <StatusBadge status={event.review.status} />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <StatusBadge status={event.severity} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <StatusBadge status={event.review.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant={event.review.status === "pending" ? "default" : "ghost"} size="sm">
                        <Link to={`/examiner/evidence/${event.id}`}>
                          {event.review.status === "pending" ? "Review" : "View"}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
