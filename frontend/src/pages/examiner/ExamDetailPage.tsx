import { useState, type ReactNode } from "react"
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileQuestion,
  ListChecks,
  Loader2,
  Pencil,
  Rocket,
  Target,
  Trash2,
  Undo2,
  Users,
} from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { BackLink } from "@/components/common/BackLink"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { MetaItem } from "@/components/common/MetaItem"
import { CardGridSkeleton, ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ExamCodeBox } from "@/components/examiner/ExamCodeBox"
import { JoinRequestList } from "@/components/examiner/JoinRequestList"
import { ScheduleDialog } from "@/components/examiner/ScheduleDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  useDeleteExam,
  useExaminerAttempts,
  useExaminerExam,
  useJoinRequests,
  usePublishExam,
  useUnpublishExam,
} from "@/hooks/queries/useExaminer"
import { areResultsVisible, isExamEditable } from "@/lib/exams"
import { formatDateTime, formatDuration, toPercent } from "@/lib/format"
import { scoreOutcome } from "@/lib/results"
import { publishProblems } from "@/services/examinerService"
import type { ExaminerExamView } from "@/types"

type PendingAction = "publish" | "unpublish" | "delete" | null

export function ExamDetailPage() {
  const { examId = "" } = useParams()
  const { data: exam, isPending, isError, refetch } = useExaminerExam(examId)

  return (
    <div className="flex flex-col gap-6">
      <BackLink to="/examiner/exams">Back to examinations</BackLink>
      {isPending ? (
        <CardGridSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !exam ? (
        <EmptyState icon={FileQuestion} title="Examination not found" description="It may have been deleted." />
      ) : (
        <ExamDetail exam={exam} />
      )}
    </div>
  )
}

function ExamDetail({ exam }: { exam: ExaminerExamView }) {
  const navigate = useNavigate()
  const publish = usePublishExam()
  const unpublish = useUnpublishExam()
  const deleteExam = useDeleteExam()
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [confirm, setConfirm] = useState<PendingAction>(null)

  const editable = isExamEditable(exam)
  const problems = exam.published ? [] : publishProblems(exam)

  // Wrap each action so errors become a toast instead of a crash.
  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action()
      toast.success(success)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.")
    }
  }

  const confirmCopy = {
    publish: {
      title: "Publish this examination?",
      description:
        "An Exam ID will be generated for students to request access. You can still edit it until it opens.",
      label: "Publish",
      onConfirm: () => run(() => publish.mutateAsync(exam.id), "Examination published"),
    },
    unpublish: {
      title: "Move back to draft?",
      description: "Students won't see it any more. Approved students keep their approval if you publish again.",
      label: "Unpublish",
      onConfirm: () => run(() => unpublish.mutateAsync(exam.id), "Moved back to draft"),
    },
    delete: {
      title: "Delete this examination?",
      description: "Its questions and join requests are removed permanently. This cannot be undone.",
      label: "Delete",
      onConfirm: async () => {
        try {
          await deleteExam.mutateAsync(exam.id)
          toast.success("Examination deleted")
          navigate("/examiner/exams")
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Couldn't delete.")
        }
      },
    },
  }
  const dialog = confirm ? confirmCopy[confirm] : null

  return (
    <>
      {/* Title row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{exam.courseCode}</Badge>
            <StatusBadge status={exam.status} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{exam.title}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <MetaItem icon={Clock}>{formatDuration(exam.durationMinutes)}</MetaItem>
            <MetaItem icon={ListChecks}>
              {exam.questions.length} {exam.questions.length === 1 ? "question" : "questions"}
            </MetaItem>
            <MetaItem icon={Target}>
              {exam.totalMarks} marks · pass {exam.passingMarks} ({exam.passPercent}%)
            </MetaItem>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable && (
            <Button asChild variant="outline">
              <Link to={`/examiner/exams/${exam.id}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
          )}
          {editable && (
            <Button variant="outline" onClick={() => setScheduleOpen(true)}>
              <CalendarClock /> {exam.startTime ? "Reschedule" : "Schedule"}
            </Button>
          )}
          {exam.status === "draft" && (
            <Button onClick={() => setConfirm("publish")} disabled={problems.length > 0 || publish.isPending}>
              {publish.isPending ? <Loader2 className="animate-spin" /> : <Rocket />} Publish
            </Button>
          )}
          {exam.status === "scheduled" && (
            <Button variant="outline" onClick={() => setConfirm("unpublish")}>
              <Undo2 /> Unpublish
            </Button>
          )}
          {exam.attemptCount === 0 && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirm("delete")}
            >
              <Trash2 /> Delete
            </Button>
          )}
        </div>
      </div>

      {/* Before publishing: show what's still missing */}
      {exam.status === "draft" && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="font-semibold">Ready to publish?</CardTitle>
            <CardDescription>Complete these steps, then press Publish to get the Exam ID.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-3">
              <ChecklistItem done label="Exam details" />
              <ChecklistItem
                done={exam.questions.length > 0}
                label={`Questions (${exam.questions.length})`}
                action={
                  <Link to={`/examiner/exams/${exam.id}/questions`} className="text-primary hover:underline">
                    Add
                  </Link>
                }
              />
              <ChecklistItem
                // publishProblems lists at most one question problem and one schedule problem.
                done={problems.length === (exam.questions.length > 0 ? 0 : 1)}
                label="Schedule in the future"
                action={
                  <button type="button" onClick={() => setScheduleOpen(true)} className="text-primary hover:underline">
                    Set
                  </button>
                }
              />
            </ul>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="requests">
            Join requests
            {exam.pendingRequestCount > 0 && (
              <Badge variant="warning" className="h-5 px-1.5 tabular-nums">
                {exam.pendingRequestCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="attempts">Attempts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab exam={exam} />
        </TabsContent>
        <TabsContent value="requests" className="mt-4">
          <RequestsTab examId={exam.id} />
        </TabsContent>
        <TabsContent value="attempts" className="mt-4">
          <AttemptsTab examId={exam.id} />
        </TabsContent>
      </Tabs>

      <ScheduleDialog exam={exam} open={scheduleOpen} onOpenChange={setScheduleOpen} />
      {dialog && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setConfirm(null)}
          title={dialog.title}
          description={dialog.description}
          confirmLabel={dialog.label}
          destructive={confirm === "delete"}
          onConfirm={dialog.onConfirm}
        />
      )}
    </>
  )
}

function ChecklistItem({ done, label, action }: { done: boolean; label: string; action?: ReactNode }) {
  return (
    <li className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
      {done ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4 text-muted-foreground" />}
      <span className={done ? "" : "text-muted-foreground"}>{label}</span>
      {!done && action && <span className="ml-auto text-sm font-medium">{action}</span>}
    </li>
  )
}

function OverviewTab({ exam }: { exam: ExaminerExamView }) {
  const proctoring = [
    { on: exam.proctoring.webcamRequired, label: "Webcam required" },
    { on: exam.proctoring.fullScreenRequired, label: "Full-screen mode" },
    { on: exam.proctoring.tabSwitchMonitoring, label: "Tab-switch monitoring" },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">About</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-muted-foreground">{exam.description || "No description."}</p>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Course">{exam.courseName}</Detail>
              <Detail label="Opens">{exam.startTime ? formatDateTime(exam.startTime) : "Not scheduled"}</Detail>
              <Detail label="Closes">{exam.endTime ? formatDateTime(exam.endTime) : "Not scheduled"}</Detail>
              <Detail label="Results">
                {exam.releaseResultsImmediately
                  ? "Shown right after submitting"
                  : areResultsVisible(exam)
                    ? "Released to students"
                    : "Hidden until you release them"}
              </Detail>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            {exam.instructions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No instructions.</p>
            ) : (
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                {exam.instructions.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Student access</CardTitle>
            <CardDescription>Students join by entering the Exam ID.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {exam.code ? (
              <ExamCodeBox code={exam.code} />
            ) : (
              <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                The Exam ID is generated when you publish.
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 text-center">
              <MiniStat label="Approved" value={exam.approvedStudentCount} />
              <MiniStat label="Waiting" value={exam.pendingRequestCount} />
              <MiniStat label="Attempts" value={exam.attemptCount} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Proctoring</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {proctoring.map((p) => (
                <li key={p.label} className="flex items-center gap-2">
                  {p.on ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4 text-muted-foreground" />}
                  <span className={p.on ? "" : "text-muted-foreground"}>{p.label}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-2">
          <Button asChild variant="outline">
            <Link to={`/examiner/exams/${exam.id}/questions`}>
              <ListChecks /> {isExamEditable(exam) ? "Manage questions" : "View questions"}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={`/examiner/results?exam=${exam.id}`}>
              <BarChart3 /> View results
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-muted/60 p-2">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

function RequestsTab({ examId }: { examId: string }) {
  const { data, isPending, isError, refetch } = useJoinRequests()
  const requests = data?.filter((r) => r.examId === examId) ?? []
  // Pending ones first so they're easy to act on.
  const sorted = [...requests].sort(
    (a, b) => Number(b.status === "awaiting_approval") - Number(a.status === "awaiting_approval"),
  )

  return (
    <Card>
      <CardContent>
        {isPending ? (
          <ListSkeleton rows={4} />
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (
          <JoinRequestList requests={sorted} showExam={false} emptyText="No student has requested to join yet." />
        )}
      </CardContent>
    </Card>
  )
}

function AttemptsTab({ examId }: { examId: string }) {
  const { data, isPending, isError, refetch } = useExaminerAttempts()
  const attempts = data?.filter((a) => a.examId === examId) ?? []

  return (
    <Card>
      <CardContent>
        {isPending ? (
          <ListSkeleton rows={4} />
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : attempts.length === 0 ? (
          <EmptyState icon={Users} title="No attempts yet" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden md:table-cell">Progress</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="hidden sm:table-cell">Outcome</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attempts.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <p className="font-medium">{a.studentName}</p>
                    <p className="text-xs text-muted-foreground">{a.registrationNo}</p>
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      <StatusBadge status={a.status} />
                      {a.status !== "in_progress" && <StatusBadge status={scoreOutcome(a)} />}
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                    {a.answeredCount}/{a.totalQuestions} answered
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {a.score === null ? "—" : `${a.score}/${a.totalMarks} (${toPercent(a.score, a.totalMarks)}%)`}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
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
        )}
      </CardContent>
    </Card>
  )
}
