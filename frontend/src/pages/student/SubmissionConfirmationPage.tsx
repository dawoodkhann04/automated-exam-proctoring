import { CheckCircle2, Clock, FileCheck2, Hourglass, LayoutDashboard, SearchX, Timer } from "lucide-react"
import { Link, useParams } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useAttempt } from "@/hooks/queries/useStudentExams"
import { formatDateTime, formatDuration, toPercent } from "@/lib/format"
import { getOutcome } from "@/lib/results"

/** /student/attempts/:attemptId/submitted — shown right after an exam is submitted. */
export function SubmissionConfirmationPage() {
  const { attemptId = "" } = useParams()
  const { data: attempt, isPending, isError, refetch } = useAttempt(attemptId)

  if (isPending) return <Skeleton className="mx-auto h-96 w-full max-w-2xl" />
  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (!attempt) {
    return (
      <EmptyState
        icon={SearchX}
        title="Submission not found"
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/student/history">Go to exam history</Link>
          </Button>
        }
      />
    )
  }

  const auto = attempt.status === "auto_submitted"
  const outcome = getOutcome(attempt)
  const released = outcome !== "result_pending" && attempt.score !== null

  const details = [
    { icon: Clock, label: "Submitted at", value: attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—" },
    {
      icon: Timer,
      label: "Time taken",
      value: attempt.timeTakenMinutes === null ? "—" : formatDuration(attempt.timeTakenMinutes),
    },
    { icon: FileCheck2, label: "Questions answered", value: `${attempt.answeredCount} of ${attempt.totalQuestions}` },
  ]

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col items-center gap-4 pt-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="size-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Examination submitted</h1>
            <p className="text-sm text-muted-foreground">
              {attempt.examTitle} · {attempt.courseCode}
            </p>
          </div>
          <StatusBadge status={attempt.status} />
        </CardContent>

        <CardContent>
          <dl className="grid gap-3 sm:grid-cols-3">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-lg border p-3">
                <Icon className="mb-2 size-4 text-muted-foreground" />
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>

        {auto && (
          <CardContent>
            <Alert>
              <Hourglass />
              <AlertTitle>Submitted automatically</AlertTitle>
              <AlertDescription>Time ran out, so your saved answers were submitted for you.</AlertDescription>
            </Alert>
          </CardContent>
        )}

        <CardContent>
          {released ? (
            <div className="space-y-3 rounded-lg bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Your score</span>
                <StatusBadge status={outcome} />
              </div>
              <p className="text-3xl font-semibold tabular-nums">
                {toPercent(attempt.score!, attempt.totalMarks)}%
                <span className="ml-2 text-base font-normal text-muted-foreground">
                  ({attempt.score} / {attempt.totalMarks} marks)
                </span>
              </p>
              <Progress value={toPercent(attempt.score!, attempt.totalMarks)} className="h-2" />
            </div>
          ) : (
            <p className="rounded-lg bg-muted/50 p-4 text-center text-sm text-muted-foreground">
              Your result will appear in <span className="font-medium text-foreground">Results</span> once your examiner
              releases it.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link to="/student">
              <LayoutDashboard /> Back to dashboard
            </Link>
          </Button>
          {released ? (
            <Button asChild className="w-full sm:w-auto">
              <Link to={`/student/results/${attempt.id}`}>View detailed result</Link>
            </Button>
          ) : (
            <Button asChild className="w-full sm:w-auto">
              <Link to="/student/history">View exam history</Link>
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
