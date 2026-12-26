import { CalendarDays, Clock, FileQuestion, Hourglass } from "lucide-react"
import { Link } from "react-router"

import { MetaItem } from "@/components/common/MetaItem"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDateTime, formatDuration, formatRelative } from "@/lib/format"
import type { StudentExam } from "@/types"

interface ExamCardProps {
  exam: StudentExam
  /** "available" = can start now; "upcoming" = scheduled for later. */
  variant: "available" | "upcoming"
}

/** One examination shown as a card on the dashboard, available and upcoming pages. */
export function ExamCard({ exam, variant }: ExamCardProps) {
  const awaitingApproval = exam.accessStatus === "awaiting_approval"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium text-primary">{exam.courseCode}</p>
          {awaitingApproval ? (
            <StatusBadge status="awaiting_approval" />
          ) : exam.attemptState === "in_progress" ? (
            <StatusBadge status="in_progress" />
          ) : (
            <StatusBadge status={variant === "available" ? "live" : "scheduled"} />
          )}
        </div>
        <CardTitle className="text-base font-semibold">{exam.title}</CardTitle>
        <CardDescription>{exam.examinerName}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-wrap content-start gap-x-4 gap-y-2">
        {variant === "available" ? (
          <MetaItem icon={Hourglass}>Closes {formatRelative(exam.endTime)}</MetaItem>
        ) : (
          <MetaItem icon={CalendarDays}>{formatDateTime(exam.startTime)}</MetaItem>
        )}
        <MetaItem icon={Clock}>{formatDuration(exam.durationMinutes)}</MetaItem>
        <MetaItem icon={FileQuestion}>
          {exam.totalQuestions} questions · {exam.totalMarks} marks
        </MetaItem>
      </CardContent>

      <CardFooter>
        {awaitingApproval ? (
          <p className="text-sm text-muted-foreground">Waiting for the examiner to accept your request.</p>
        ) : variant === "available" ? (
          <Button asChild className="w-full">
            <Link to={`/student/exams/${exam.id}`}>
              {exam.attemptState === "in_progress" ? "Resume examination" : "View instructions & start"}
            </Link>
          </Button>
        ) : (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Opens {formatRelative(exam.startTime)}</span>
            <Button asChild variant="outline" size="sm">
              <Link to={`/student/exams/${exam.id}`}>Details</Link>
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  )
}
