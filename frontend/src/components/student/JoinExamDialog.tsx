import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, KeyRound, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useJoinExam } from "@/hooks/queries/useStudentExams"

const joinSchema = z.object({
  code: z.string().trim().min(4, "Enter the Exam ID your examiner shared with you."),
})
type JoinFormValues = z.infer<typeof joinSchema>

/**
 * "Join exam" button + popup. The student types the Exam ID and sends a
 * request; the examiner later accepts or rejects it (see the use case diagram).
 */
export function JoinExamDialog() {
  const [open, setOpen] = useState(false)
  const joinExam = useJoinExam()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<JoinFormValues>({ resolver: zodResolver(joinSchema), defaultValues: { code: "" } })

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      // Clear the form and any old error when the dialog closes.
      reset()
      joinExam.reset()
    }
  }

  function onSubmit({ code }: JoinFormValues) {
    joinExam.mutate(code, {
      onSuccess: (exam) => {
        toast.success("Request sent", { description: `Waiting for approval to join "${exam.title}".` })
        handleOpenChange(false)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <KeyRound /> Join with Exam ID
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Join an examination</DialogTitle>
            <DialogDescription>
              Enter the Exam ID from your examiner. They will review your request before you can take the exam.
            </DialogDescription>
          </DialogHeader>

          {joinExam.isError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{joinExam.error.message}</AlertDescription>
            </Alert>
          )}

          <Field data-invalid={!!errors.code}>
            <FieldLabel htmlFor="exam-code">Exam ID</FieldLabel>
            <Input
              id="exam-code"
              placeholder="e.g. CS310-4F7K"
              autoComplete="off"
              className="font-mono uppercase"
              aria-invalid={!!errors.code}
              {...register("code")}
            />
            <FieldError errors={[errors.code]} />
            {/* Demo hint: remove when connected to the real backend */}
            <FieldDescription>
              Demo: try <span className="font-mono">PHY101-8QX2</span>
            </FieldDescription>
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={joinExam.isPending}>
              {joinExam.isPending && <Loader2 className="animate-spin" />}
              Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
