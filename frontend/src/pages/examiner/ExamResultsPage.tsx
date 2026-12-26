import { Award, BarChart3, CheckCircle2, Eye, EyeOff, Loader2, Users } from "lucide-react"
import { useSearchParams } from "react-router"
import { toast } from "sonner"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useExaminerAttempts, useMyExams, useSetResultsReleased } from "@/hooks/queries/useExaminer"
import { areResultsVisible } from "@/lib/exams"
import { formatDuration, toPercent } from "@/lib/format"
import { scoreOutcome } from "@/lib/results"
import type { ExaminerExamView } from "@/types"

/** Marks for one exam, with the button that shows them to students. */
export function ExamResultsPage() {
  const { data: exams, isPending: examsPending, isError: examsError, refetch } = useMyExams()
  const [params, setParams] = useSearchParams()

  // Exams that have at least one attempt, newest first.
  const withAttempts = exams?.filter((e) => e.attemptCount > 0) ?? []
  const selectedId = params.get("exam") ?? withAttempts[0]?.id ?? ""
  const selected = exams?.find((e) => e.id === selectedId)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Results"
        description="Review marks and choose when students can see them."
        actions={
          withAttempts.length > 0 && (
            <Select value={selectedId} onValueChange={(value) => setParams({ exam: value }, { replace: true })}>
              <SelectTrigger className="w-full sm:w-72" aria-label="Choose examination">
                <SelectValue placeholder="Choose an examination" />
              </SelectTrigger>
              <SelectContent>
                {withAttempts.map((exam) => (
                  <SelectItem key={exam.id} value={exam.id}>
                    {exam.courseCode} · {exam.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />

      {examsPending ? (
        <ListSkeleton rows={6} />
      ) : examsError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !selected ? (
        <EmptyState icon={BarChart3} title="No results yet" description="Results appear once students submit an examination." />
      ) : (
        <ResultsForExam exam={selected} />
      )}
    </div>
  )
}

function ResultsForExam({ exam }: { exam: ExaminerExamView }) {
  const { data, isPending, isError, refetch } = useExaminerAttempts()
  const setReleased = useSetResultsReleased()

  // Finished attempts only, ranked by score (ties: faster first).
  const finished = (data ?? [])
    .filter((a) => a.examId === exam.id && a.score !== null)
    .sort((a, b) => b.score! - a.score! || (a.timeTakenMinutes ?? 0) - (b.timeTakenMinutes ?? 0))
  const inProgress = (data ?? []).filter((a) => a.examId === exam.id && a.status === "in_progress").length

  const percents = finished.map((a) => toPercent(a.score!, a.totalMarks))
  const average = percents.length ? Math.round(percents.reduce((s, p) => s + p, 0) / percents.length) : null
  const highest = percents.length ? Math.max(...percents) : null
  const passed = finished.filter((a) => scoreOutcome(a) === "passed").length

  const visible = areResultsVisible(exam)

  function toggleRelease() {
    setReleased.mutate(
      { examId: exam.id, released: !exam.resultsReleased },
      {
        onSuccess: () => toast.success(exam.resultsReleased ? "Results hidden from students" : "Results released to students"),
        onError: (error) => toast.error(error.message),
      },
    )
  }

  return (
    <>
      {/* Release control */}
      <Alert className={visible ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5"}>
        {visible ? <Eye className="text-success" /> : <EyeOff className="text-warning" />}
        <AlertTitle>{visible ? "Students can see these results" : "Results are hidden from students"}</AlertTitle>
        <AlertDescription>
          {exam.releaseResultsImmediately
            ? "This exam shows each student their score as soon as they submit (set in the exam settings)."
            : visible
              ? "You released these results. Hide them again if you need to re-check anything."
              : "Review the marks below, then release them when you're ready."}
        </AlertDescription>
        {!exam.releaseResultsImmediately && (
          <div className="col-start-2 mt-2">
            <Button size="sm" variant={visible ? "outline" : "default"} onClick={toggleRelease} disabled={setReleased.isPending}>
              {setReleased.isPending ? <Loader2 className="animate-spin" /> : visible ? <EyeOff /> : <Eye />}
              {visible ? "Hide results" : "Release results"}
            </Button>
          </div>
        )}
      </Alert>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Submissions"
          value={data ? finished.length : "–"}
          icon={Users}
          hint={inProgress ? `${inProgress} still in progress` : `${exam.approvedStudentCount} approved students`}
        />
        <StatCard label="Average score" value={average === null ? "–" : `${average}%`} icon={BarChart3} />
        <StatCard label="Highest score" value={highest === null ? "–" : `${highest}%`} icon={Award} />
        <StatCard
          label="Pass rate"
          value={finished.length ? `${toPercent(passed, finished.length)}%` : "–"}
          icon={CheckCircle2}
          hint={finished.length ? `${passed} of ${finished.length} passed` : undefined}
        />
      </section>

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={6} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : finished.length === 0 ? (
            <EmptyState icon={BarChart3} title="No submissions yet" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead className="md:w-56">Score</TableHead>
                  <TableHead className="hidden lg:table-cell">Correct</TableHead>
                  <TableHead className="hidden lg:table-cell">Time taken</TableHead>
                  <TableHead className="hidden xl:table-cell">Submission</TableHead>
                  <TableHead className="hidden sm:table-cell">Outcome</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {finished.map((a, index) => {
                  const percent = toPercent(a.score!, a.totalMarks)
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium tabular-nums">{index + 1}</TableCell>
                      <TableCell>
                        <p className="font-medium">{a.studentName}</p>
                        <p className="text-xs text-muted-foreground">{a.registrationNo}</p>
                        <div className="mt-1 sm:hidden">
                          <StatusBadge status={scoreOutcome(a)} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress value={percent} className="hidden h-1.5 w-20 md:block" />
                          <span className="text-sm tabular-nums">
                            {a.score}/{a.totalMarks} ({percent}%)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden tabular-nums lg:table-cell">
                        {a.correctCount ?? "—"}/{a.totalQuestions}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {a.timeTakenMinutes === null ? "—" : formatDuration(a.timeTakenMinutes)}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <StatusBadge status={a.status} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge status={scoreOutcome(a)} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}
