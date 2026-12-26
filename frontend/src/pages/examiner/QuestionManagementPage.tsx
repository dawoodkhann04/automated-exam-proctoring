import { useState } from "react"
import { ArrowDown, ArrowUp, CheckCircle2, FileQuestion, Lock, Pencil, Plus, Trash2 } from "lucide-react"
import { useParams } from "react-router"
import { toast } from "sonner"

import { BackLink } from "@/components/common/BackLink"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { QuestionFormDialog } from "@/components/examiner/QuestionFormDialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useDeleteQuestion, useExaminerExam, useMoveQuestion } from "@/hooks/queries/useExaminer"
import { isExamEditable } from "@/lib/exams"
import { cn } from "@/lib/utils"
import type { ExaminerExamView, ExaminerQuestion } from "@/types"

const LETTERS = ["A", "B", "C", "D", "E", "F"]

/** "new" = adding a question; a question = editing it; null = dialog closed. */
type Editing = "new" | ExaminerQuestion | null

export function QuestionManagementPage() {
  const { examId = "" } = useParams()
  const { data: exam, isPending, isError, refetch } = useExaminerExam(examId)

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={`/examiner/exams/${examId}`}>Back to examination</BackLink>
      {isPending ? (
        <ListSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !exam ? (
        <EmptyState icon={FileQuestion} title="Examination not found" />
      ) : (
        <QuestionManager exam={exam} />
      )}
    </div>
  )
}

function QuestionManager({ exam }: { exam: ExaminerExamView }) {
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<ExaminerQuestion | null>(null)
  const deleteQuestion = useDeleteQuestion()
  const moveQuestion = useMoveQuestion()
  const editable = isExamEditable(exam)

  const editingNumber =
    editing === "new" ? exam.questions.length + 1 : editing ? exam.questions.indexOf(editing) + 1 : 0

  function move(question: ExaminerQuestion, direction: -1 | 1) {
    moveQuestion.mutate(
      { examId: exam.id, questionId: question.id, direction },
      { onError: (error) => toast.error(error.message) },
    )
  }

  return (
    <>
      <PageHeader
        title="Questions"
        description={`${exam.courseCode} · ${exam.title}`}
        actions={
          editable && (
            <Button onClick={() => setEditing("new")}>
              <Plus /> Add question
            </Button>
          )
        }
      />

      {/* Totals */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">
          {exam.questions.length} {exam.questions.length === 1 ? "question" : "questions"}
        </Badge>
        <Badge variant="secondary">
          {exam.totalMarks} total {exam.totalMarks === 1 ? "mark" : "marks"}
        </Badge>
        <Badge variant="secondary">
          Pass mark {exam.passingMarks} ({exam.passPercent}%)
        </Badge>
      </div>

      {!editable && (
        <Alert>
          <Lock />
          <AlertTitle>Questions are locked</AlertTitle>
          <AlertDescription>
            This examination has already opened, so questions can be viewed but not changed.
          </AlertDescription>
        </Alert>
      )}

      {exam.questions.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No questions yet"
          description="Add multiple-choice questions. You can reorder them later."
          action={
            editable && (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus /> Add the first question
              </Button>
            )
          }
        />
      ) : (
        <ol className="flex flex-col gap-4">
          {exam.questions.map((question, index) => (
            <li key={question.id}>
              <Card>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-sm font-semibold text-secondary-foreground">
                      {index + 1}
                    </span>
                    <p className="flex-1 pt-0.5 font-medium">{question.text}</p>
                    <Badge variant="outline" className="shrink-0">
                      {question.marks} {question.marks === 1 ? "mark" : "marks"}
                    </Badge>
                  </div>

                  <ul className="grid gap-2 sm:grid-cols-2">
                    {question.options.map((option, i) => {
                      const correct = i === question.correctIndex
                      return (
                        <li
                          key={i}
                          className={cn(
                            "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                            correct && "border-success/50 bg-success/5 font-medium",
                          )}
                        >
                          <span className="text-muted-foreground">{LETTERS[i]}.</span>
                          <span className="flex-1">{option}</span>
                          {correct && <CheckCircle2 className="size-4 text-success" aria-label="Correct answer" />}
                        </li>
                      )
                    })}
                  </ul>

                  {editable && (
                    <div className="flex flex-wrap justify-end gap-1 border-t pt-3">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => move(question, -1)}
                        disabled={index === 0 || moveQuestion.isPending}
                        aria-label={`Move question ${index + 1} up`}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => move(question, 1)}
                        disabled={index === exam.questions.length - 1 || moveQuestion.isPending}
                        aria-label={`Move question ${index + 1} down`}
                      >
                        <ArrowDown />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditing(question)}>
                        <Pencil /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleting(question)}
                      >
                        <Trash2 /> Delete
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}

      {editable && exam.questions.length > 0 && (
        <Button variant="outline" className="self-center" onClick={() => setEditing("new")}>
          <Plus /> Add another question
        </Button>
      )}

      <QuestionFormDialog
        examId={exam.id}
        question={editing === "new" ? undefined : (editing ?? undefined)}
        questionNumber={editingNumber}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this question?"
        description={deleting ? `"${deleting.text}" will be removed from the examination.` : ""}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return
          try {
            await deleteQuestion.mutateAsync({ examId: exam.id, questionId: deleting.id })
            toast.success("Question deleted")
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Couldn't delete.")
          }
        }}
      />
    </>
  )
}
