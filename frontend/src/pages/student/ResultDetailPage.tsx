import { CheckCircle2, Circle, Clock, MinusCircle, SearchX, XCircle } from "lucide-react"
import { Link, useParams } from "react-router"

import { BackLink } from "@/components/common/BackLink"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useAttempt } from "@/hooks/queries/useStudentExams"
import { formatDateTime, formatDuration, toPercent } from "@/lib/format"
import { getOutcome } from "@/lib/results"
import { cn } from "@/lib/utils"
import type { QuestionReview } from "@/types"

function QuestionReviewItem({ item }: { item: QuestionReview }) {
  const unanswered = item.yourAnswer === null
  const correct = !unanswered && item.marksAwarded === item.marks
  const Icon = unanswered ? MinusCircle : correct ? CheckCircle2 : XCircle

  return (
    <li className="flex gap-3 py-4 first:pt-0 last:pb-0">
      <Icon
        className={cn(
          "mt-0.5 size-5 shrink-0",
          unanswered ? "text-muted-foreground" : correct ? "text-success" : "text-destructive",
        )}
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium">
            {item.number}. {item.question}
          </p>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {item.marksAwarded}/{item.marks}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Your answer:{" "}
          <span className={cn("font-medium", correct ? "text-success" : unanswered ? "" : "text-destructive")}>
            {item.yourAnswer ?? "Not answered"}
          </span>
        </p>
        {!correct && (
          <p className="text-sm text-muted-foreground">
            Correct answer: <span className="font-medium text-foreground">{item.correctAnswer}</span>
          </p>
        )}
      </div>
    </li>
  )
}

export function ResultDetailPage() {
  const { attemptId = "" } = useParams()
  const { data: attempt, isPending, isError, refetch } = useAttempt(attemptId)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }
  if (isError) return <ErrorState onRetry={() => refetch()} />

  const outcome = attempt ? getOutcome(attempt) : null
  if (!attempt || outcome === "result_pending" || attempt.score === null) {
    return (
      <EmptyState
        icon={SearchX}
        title="Result not available"
        description="This result doesn't exist or hasn't been released by your examiner yet."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/student/results">Back to results</Link>
          </Button>
        }
      />
    )
  }

  const percent = toPercent(attempt.score, attempt.totalMarks)
  const breakdown = [
    { label: "Correct", value: attempt.correctCount, icon: CheckCircle2, className: "text-success" },
    { label: "Incorrect", value: attempt.incorrectCount, icon: XCircle, className: "text-destructive" },
    { label: "Unanswered", value: attempt.unansweredCount, icon: Circle, className: "text-muted-foreground" },
    {
      label: "Time taken",
      value: attempt.timeTakenMinutes === null ? "—" : formatDuration(attempt.timeTakenMinutes),
      icon: Clock,
      className: "text-primary",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <BackLink to="/student/results">Back to results</BackLink>

      <div className="space-y-1">
        <p className="text-sm font-medium text-primary">{attempt.courseCode}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{attempt.examTitle}</h1>
        <p className="text-sm text-muted-foreground">
          Submitted {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—"}
          {attempt.status === "auto_submitted" && " (automatically, when time ran out)"}
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex flex-col items-center gap-2 md:border-r md:pr-8">
            <p className="text-5xl font-semibold tracking-tight tabular-nums">{percent}%</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {attempt.score} / {attempt.totalMarks} marks
            </p>
            <StatusBadge status={outcome ?? "result_pending"} />
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Your score</span>
                <span>
                  Pass mark: {attempt.passingMarks} ({toPercent(attempt.passingMarks, attempt.totalMarks)}%)
                </span>
              </div>
              <Progress value={percent} className="h-2" />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {breakdown.map(({ label, value, icon: Icon, className }) => (
                <div key={label} className="rounded-lg border p-3">
                  <Icon className={cn("mb-2 size-4", className)} />
                  <p className="text-lg font-semibold tabular-nums">{value ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Question review</CardTitle>
          <CardDescription>Your answers compared with the correct answers.</CardDescription>
        </CardHeader>
        <CardContent>
          {attempt.review.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Your examiner has not made question-by-question review available for this exam.
            </p>
          ) : (
            <ul className="divide-y">
              {attempt.review.map((item) => (
                <QuestionReviewItem key={item.number} item={item} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
