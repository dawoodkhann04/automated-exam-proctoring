import { Controller, useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { useSaveQuestion } from "@/hooks/queries/useExaminer"
import { cn } from "@/lib/utils"
import { questionSchema, type QuestionValues } from "@/schemas/exam"
import type { ExaminerQuestion } from "@/types"

const LETTERS = ["A", "B", "C", "D", "E", "F"]
const MAX_OPTIONS = 6

interface QuestionFormDialogProps {
  examId: string
  /** Pass a question to edit it; leave undefined to add a new one. */
  question?: ExaminerQuestion
  /** Shown in the title, e.g. "Question 5". */
  questionNumber: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Add or edit one multiple-choice question. */
export function QuestionFormDialog({ examId, question, questionNumber, open, onOpenChange }: QuestionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        {/* Mounted only while open, so the form resets every time it opens */}
        {open && (
          <QuestionForm
            examId={examId}
            question={question}
            questionNumber={questionNumber}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function QuestionForm({
  examId,
  question,
  questionNumber,
  onDone,
}: {
  examId: string
  question?: ExaminerQuestion
  questionNumber: number
  onDone: () => void
}) {
  const saveQuestion = useSaveQuestion()

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: question
      ? {
          text: question.text,
          options: question.options.map((text) => ({ text })),
          correctIndex: question.correctIndex,
          marks: question.marks,
        }
      : { text: "", options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }], correctIndex: -1, marks: 2 },
  })

  // useFieldArray manages a list of inputs we can add to and remove from.
  const { fields, append, remove } = useFieldArray({ control, name: "options" })

  function removeOption(index: number) {
    const correct = getValues("correctIndex")
    remove(index)
    // Keep the "correct answer" pointing at the same option after the list shifts.
    if (correct === index) setValue("correctIndex", -1)
    else if (correct > index) setValue("correctIndex", correct - 1)
  }

  function onSubmit(values: QuestionValues) {
    saveQuestion.mutate(
      { examId, questionId: question?.id, values },
      {
        onSuccess: () => {
          toast.success(question ? "Question updated" : "Question added")
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{question ? `Edit question ${questionNumber}` : `Add question ${questionNumber}`}</DialogTitle>
        <DialogDescription>Multiple choice with one correct answer.</DialogDescription>
      </DialogHeader>

      {saveQuestion.isError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{saveQuestion.error.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <Field data-invalid={!!errors.text}>
          <FieldLabel htmlFor="question-text">Question</FieldLabel>
          <Textarea id="question-text" rows={3} placeholder="Type the question…" aria-invalid={!!errors.text} {...register("text")} />
          <FieldError errors={[errors.text]} />
        </Field>

        <Controller
          name="correctIndex"
          control={control}
          render={({ field }) => (
            <FieldSet data-invalid={!!errors.correctIndex || !!errors.options}>
              <FieldLegend variant="label">Answer options</FieldLegend>
              <FieldDescription className="-mt-1">Select the circle next to the correct answer.</FieldDescription>
              <RadioGroup
                value={field.value >= 0 ? String(field.value) : ""}
                onValueChange={(value) => field.onChange(Number(value))}
                className="gap-2"
              >
                {fields.map((item, index) => {
                  const isCorrect = field.value === index
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-2 pl-3",
                        isCorrect && "border-success/50 bg-success/5",
                      )}
                    >
                      <RadioGroupItem value={String(index)} id={`correct-${index}`} aria-label={`Mark option ${LETTERS[index]} as correct`} />
                      <span className="w-4 text-sm font-semibold text-muted-foreground">{LETTERS[index]}</span>
                      <Input
                        placeholder={`Option ${LETTERS[index]}`}
                        aria-invalid={!!errors.options?.[index]?.text}
                        className="flex-1"
                        {...register(`options.${index}.text`)}
                      />
                      {isCorrect && <span className="hidden text-xs font-medium text-success sm:inline">Correct</span>}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeOption(index)}
                        disabled={fields.length <= 2}
                        aria-label={`Remove option ${LETTERS[index]}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )
                })}
              </RadioGroup>
              {/* Errors for individual empty options, then for the whole list */}
              {/* Read by index: with a list-level error too, RHF stores these as an object, not an array */}
              <FieldError errors={fields.map((_, i) => errors.options?.[i]?.text)} />
              <FieldError errors={[errors.options?.root, errors.correctIndex]} />
              {fields.length < MAX_OPTIONS && (
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append({ text: "" })}>
                  <Plus /> Add option
                </Button>
              )}
            </FieldSet>
          )}
        />

        <Field data-invalid={!!errors.marks} className="max-w-40">
          <FieldLabel htmlFor="question-marks">Marks</FieldLabel>
          <Input id="question-marks" type="number" min={1} max={20} aria-invalid={!!errors.marks} {...register("marks", { valueAsNumber: true })} />
          <FieldError errors={[errors.marks]} />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={saveQuestion.isPending}>
          {saveQuestion.isPending && <Loader2 className="animate-spin" />}
          {question ? "Save changes" : "Add question"}
        </Button>
      </DialogFooter>
    </form>
  )
}
