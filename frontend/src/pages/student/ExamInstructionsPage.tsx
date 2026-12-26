import { useState } from "react"
import {
  AppWindow,
  CalendarDays,
  Camera,
  Clock,
  FileQuestion,
  Info,
  Maximize,
  Play,
  SearchX,
  ShieldCheck,
  Target,
  User,
  UserCheck,
  type LucideIcon,
} from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"

import { BackLink } from "@/components/common/BackLink"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { useStudentExam } from "@/hooks/queries/useStudentExams"
import { formatDateTime, formatDuration, formatRelative } from "@/lib/format"
import type { ProctoringSettings, StudentExam } from "@/types"

/** Text and icon for each proctoring rule the examiner can turn on. */
const PROCTORING_RULES: { key: keyof ProctoringSettings; icon: LucideIcon; title: string; text: string }[] = [
  { key: "webcamRequired", icon: Camera, title: "Webcam required", text: "Your camera must stay on for the whole exam." },
  { key: "fullScreenRequired", icon: Maximize, title: "Full-screen mode", text: "The exam runs in full screen. Leaving it is recorded." },
  { key: "tabSwitchMonitoring", icon: AppWindow, title: "Tab monitoring", text: "Switching tabs or windows is recorded." },
]

/** Why the Start button is disabled, or null if the student can start. */
function blockReason(exam: StudentExam): string | null {
  if (exam.attemptState === "submitted") return "You have already submitted this examination."
  if (exam.attemptState === "in_progress") return null // can always resume until time runs out
  if (exam.accessStatus === "awaiting_approval") return "Your request to join is waiting for the examiner's approval."
  if (exam.accessStatus === "rejected") return "Your request to join this examination was rejected."
  const now = Date.now()
  if (new Date(exam.startTime).getTime() > now) return `This examination opens ${formatRelative(exam.startTime)}.`
  if (new Date(exam.endTime).getTime() < now) return "This examination has closed."
  return null
}

function DetailRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  )
}

export function ExamInstructionsPage() {
  // useParams reads ":examId" from the URL /student/exams/:examId
  const { examId = "" } = useParams()
  const navigate = useNavigate()
  const { data: exam, isPending, isError, refetch } = useStudentExam(examId)
  const [agreed, setAgreed] = useState(false)

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (isError) return <ErrorState onRetry={() => refetch()} />

  if (!exam) {
    return (
      <EmptyState
        icon={SearchX}
        title="Examination not found"
        description="This exam doesn't exist or you haven't requested access to it."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/student/exams">Back to available exams</Link>
          </Button>
        }
      />
    )
  }

  const blocked = blockReason(exam)
  const resuming = exam.attemptState === "in_progress"
  const activeRules = PROCTORING_RULES.filter((rule) => exam.proctoring[rule.key])

  return (
    <div className="flex flex-col gap-6">
      <BackLink to="/student/exams">Back to examinations</BackLink>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-primary">
            {exam.courseCode} · {exam.courseName}
          </span>
          <StatusBadge status={exam.accessStatus === "approved" ? (blocked ? "scheduled" : "live") : exam.accessStatus} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{exam.title}</h1>
        <p className="text-sm text-muted-foreground">{exam.description}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">Exam details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <DetailRow icon={CalendarDays} label="Opens" value={formatDateTime(exam.startTime)} />
              <DetailRow icon={CalendarDays} label="Closes" value={formatDateTime(exam.endTime)} />
              <DetailRow icon={Clock} label="Duration" value={formatDuration(exam.durationMinutes)} />
              <DetailRow
                icon={FileQuestion}
                label="Questions"
                value={`${exam.totalQuestions} multiple-choice · ${exam.totalMarks} marks`}
              />
              <DetailRow icon={Target} label="Passing marks" value={`${exam.passingMarks} of ${exam.totalMarks}`} />
              <DetailRow icon={User} label="Examiner" value={exam.examinerName} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">Instructions</CardTitle>
              <CardDescription>Read these carefully before you start.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {exam.instructions.map((text, index) => (
                  <li key={index} className="flex gap-3 text-sm">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                      {index + 1}
                    </span>
                    <span className="pt-0.5">{text}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Proctoring
              </CardTitle>
              <CardDescription>This exam is monitored.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Exam access as in the diagrams: Exam ID entered, then the examiner accepted the request. */}
              {exam.accessStatus === "approved" && (
                <div className="flex gap-3">
                  <UserCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Access approved</p>
                    <p className="text-xs text-muted-foreground">Your examiner accepted your request to join this exam.</p>
                  </div>
                </div>
              )}
              {activeRules.map(({ key, icon: Icon, title, text }) => (
                <div key={key} className="flex gap-3">
                  <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground">{text}</p>
                  </div>
                </div>
              ))}
              <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                Flagged events are reviewed by your examiner. Nothing is decided automatically.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">Ready to begin?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {blocked ? (
                <Alert>
                  <Info />
                  <AlertTitle>Not available</AlertTitle>
                  <AlertDescription>{blocked}</AlertDescription>
                </Alert>
              ) : resuming ? (
                <Alert>
                  <Info />
                  <AlertTitle>Exam in progress</AlertTitle>
                  <AlertDescription>
                    You already started this exam. Your saved answers are kept, and the timer kept running.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="flex items-start gap-3">
                  <Checkbox id="agree" checked={agreed} onCheckedChange={(checked) => setAgreed(checked === true)} />
                  <Label htmlFor="agree" className="leading-snug font-normal">
                    I have read the instructions and agree to be monitored during this examination.
                  </Label>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button
                size="lg"
                className="w-full"
                disabled={!!blocked || (!agreed && !resuming)}
                onClick={() => navigate(`/student/exams/${exam.id}/take`)}
              >
                <Play /> {resuming ? "Resume examination" : "Start examination"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}
