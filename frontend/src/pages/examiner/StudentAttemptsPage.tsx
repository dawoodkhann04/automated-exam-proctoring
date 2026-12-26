import { Search, Users } from "lucide-react"
import { useSearchParams } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useExaminerAttempts, useMyExams } from "@/hooks/queries/useExaminer"
import { formatDateTime, toPercent } from "@/lib/format"
import { scoreOutcome } from "@/lib/results"

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "in_progress", label: "In progress" },
  { value: "submitted", label: "Submitted" },
  { value: "auto_submitted", label: "Auto-submitted" },
]

/**
 * Every attempt on the examiner's exams. Filters live in the URL
 * (?exam=…&status=…&q=…) so links from other pages open pre-filtered.
 */
export function StudentAttemptsPage() {
  const { data: attempts, isPending, isError, refetch } = useExaminerAttempts()
  const { data: exams } = useMyExams()
  const [params, setParams] = useSearchParams()

  const examId = params.get("exam") ?? "all"
  const status = params.get("status") ?? "all"
  const search = params.get("q") ?? ""

  function setParam(key: string, value: string, empty: string) {
    const next = new URLSearchParams(params)
    if (value === empty) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true }) // replace: don't fill browser history with every keystroke
  }

  const term = search.trim().toLowerCase()
  const visible = (attempts ?? []).filter(
    (a) =>
      (examId === "all" || a.examId === examId) &&
      (status === "all" || a.status === status) &&
      (term === "" ||
        a.studentName.toLowerCase().includes(term) ||
        a.registrationNo.toLowerCase().includes(term) ||
        a.studentEmail.toLowerCase().includes(term)),
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Student attempts" description="Who has started or submitted your examinations." />

      <div className="grid gap-3 md:grid-cols-[1fr_200px_260px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setParam("q", e.target.value, "")}
            placeholder="Search student name, email or registration no."
            className="pl-8"
            aria-label="Search students"
          />
        </div>
        <Select value={status} onValueChange={(value) => setParam("status", value, "all")}>
          <SelectTrigger className="w-full" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={examId} onValueChange={(value) => setParam("exam", value, "all")}>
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

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={6} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={attempts.length === 0 ? Users : Search}
              title={attempts.length === 0 ? "No attempts yet" : "No matching attempts"}
            />
          ) : (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                Showing {visible.length} of {attempts.length} attempts
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="hidden lg:table-cell">Examination</TableHead>
                    <TableHead className="hidden xl:table-cell">Started</TableHead>
                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                    <TableHead className="hidden md:table-cell">Answered</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                    <TableHead className="hidden md:table-cell">Outcome</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <p className="font-medium">{a.studentName}</p>
                        <p className="text-xs text-muted-foreground">{a.registrationNo}</p>
                        {/* Phones / tablets: details from the hidden columns */}
                        <p className="text-xs text-muted-foreground lg:hidden">{a.examTitle}</p>
                        <div className="mt-1 flex flex-wrap gap-1 md:hidden">
                          <span className="sm:hidden">
                            <StatusBadge status={a.status} />
                          </span>
                          {a.status !== "in_progress" && <StatusBadge status={scoreOutcome(a)} />}
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <p>{a.examTitle}</p>
                        <p className="text-xs text-muted-foreground">{a.courseCode}</p>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground xl:table-cell">{formatDateTime(a.startedAt)}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge status={a.status} />
                      </TableCell>
                      <TableCell className="hidden tabular-nums md:table-cell">
                        {a.answeredCount}/{a.totalQuestions}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {a.score === null ? (
                          "—"
                        ) : (
                          <>
                            {a.score}/{a.totalMarks}
                            <span className="block text-xs text-muted-foreground sm:inline">
                              {" "}
                              ({toPercent(a.score, a.totalMarks)}%)
                            </span>
                          </>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {a.status === "in_progress" ? (
                          <span className="text-sm text-muted-foreground">—</span>
                        ) : (
                          <StatusBadge status={scoreOutcome(a)} />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
