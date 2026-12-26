import { Award, BarChart3, CheckCircle2, Trophy } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAttempts } from "@/hooks/queries/useStudentExams"
import { formatDate, toPercent } from "@/lib/format"
import { averagePercent, getOutcome, releasedAttempts } from "@/lib/results"

export function ResultsPage() {
  const { data: attempts, isPending, isError, refetch } = useAttempts()

  const released = attempts ? releasedAttempts(attempts) : []
  const passed = released.filter((a) => getOutcome(a) === "passed").length
  const best = released.reduce((max, a) => Math.max(max, toPercent(a.score ?? 0, a.totalMarks)), 0)
  const average = attempts ? averagePercent(attempts) : null

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Examination results" description="Marks for exams your examiners have released." />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Results released" value={attempts ? released.length : "–"} icon={BarChart3} />
        <StatCard label="Average score" value={average === null ? "–" : `${average}%`} icon={Trophy} />
        <StatCard label="Best score" value={released.length ? `${best}%` : "–"} icon={Award} />
        <StatCard
          label="Passed"
          value={attempts ? `${passed} / ${released.length}` : "–"}
          icon={CheckCircle2}
        />
      </section>

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={5} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : attempts.length === 0 ? (
            <EmptyState icon={BarChart3} title="No results yet" description="Results appear here after you take an exam." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="md:w-48">Score</TableHead>
                  <TableHead className="hidden sm:table-cell">Outcome</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((attempt) => {
                  const outcome = getOutcome(attempt)
                  const percent = attempt.score === null ? null : toPercent(attempt.score, attempt.totalMarks)
                  return (
                    <TableRow key={attempt.id}>
                      <TableCell>
                        <p className="font-medium">{attempt.examTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {attempt.courseCode}
                          {/* Phones: the date column is hidden, so show it here */}
                          <span className="md:hidden">
                            {attempt.submittedAt && ` · ${formatDate(attempt.submittedAt)}`}
                          </span>
                        </p>
                        <div className="mt-1 sm:hidden">
                          <StatusBadge status={outcome} />
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {attempt.submittedAt ? formatDate(attempt.submittedAt) : "—"}
                      </TableCell>
                      <TableCell>
                        {outcome === "result_pending" || percent === null ? (
                          <span className="text-sm text-muted-foreground">Not released</span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <Progress value={percent} className="hidden h-1.5 w-20 md:block" />
                            <span className="text-sm tabular-nums">
                              {attempt.score}/{attempt.totalMarks} ({percent}%)
                            </span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge status={outcome} />
                      </TableCell>
                      <TableCell className="text-right">
                        {/* No link until the examiner releases the result */}
                        {outcome !== "result_pending" && (
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/student/results/${attempt.id}`}>View</Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
