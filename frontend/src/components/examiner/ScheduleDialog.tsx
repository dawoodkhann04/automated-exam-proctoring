import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Loader2 } from "lucide-react"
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useSetSchedule } from "@/hooks/queries/useExaminer"
import { formatDuration, toDateTimeLocal } from "@/lib/format"
import { makeScheduleSchema, type ScheduleValues } from "@/schemas/exam"
import type { ManagedExam } from "@/types"

interface ScheduleDialogProps {
  exam: ManagedExam
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Default window: tomorrow 10:00, lasting the exam duration + 1 hour of flexibility. */
function defaultWindow(durationMinutes: number): ScheduleValues {
  const start = new Date()
  start.setDate(start.getDate() + 1)
  start.setHours(10, 0, 0, 0)
  const end = new Date(start.getTime() + (durationMinutes + 60) * 60_000)
  return { start: toDateTimeLocal(start.toISOString()), end: toDateTimeLocal(end.toISOString()) }
}

/** Set when an exam opens and closes (the "exam window"). */
export function ScheduleDialog({ exam, open, onOpenChange }: ScheduleDialogProps) {
  // The dialog content is only mounted while open, so the form starts fresh each time.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">{open && <ScheduleForm exam={exam} onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  )
}

function ScheduleForm({ exam, onDone }: { exam: ManagedExam; onDone: () => void }) {
  const setSchedule = useSetSchedule()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ScheduleValues>({
    resolver: zodResolver(makeScheduleSchema(exam.durationMinutes)),
    defaultValues:
      exam.startTime && exam.endTime
        ? { start: toDateTimeLocal(exam.startTime), end: toDateTimeLocal(exam.endTime) }
        : defaultWindow(exam.durationMinutes),
  })

  function onSubmit(values: ScheduleValues) {
    setSchedule.mutate(
      {
        examId: exam.id,
        // datetime-local has no time zone; new Date() reads it as local time.
        startTime: new Date(values.start).toISOString(),
        endTime: new Date(values.end).toISOString(),
      },
      {
        onSuccess: () => {
          toast.success("Schedule saved")
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Schedule examination</DialogTitle>
        <DialogDescription>
          Students can start any time inside this window. Each student gets {formatDuration(exam.durationMinutes)}, but
          no one can continue after it closes.
        </DialogDescription>
      </DialogHeader>

      {setSchedule.isError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{setSchedule.error.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <Field data-invalid={!!errors.start}>
          <FieldLabel htmlFor="schedule-start">Opens</FieldLabel>
          <Input id="schedule-start" type="datetime-local" aria-invalid={!!errors.start} {...register("start")} />
          <FieldError errors={[errors.start]} />
        </Field>
        <Field data-invalid={!!errors.end}>
          <FieldLabel htmlFor="schedule-end">Closes</FieldLabel>
          <Input id="schedule-end" type="datetime-local" aria-invalid={!!errors.end} {...register("end")} />
          <FieldDescription>Times are in your computer&apos;s time zone.</FieldDescription>
          <FieldError errors={[errors.end]} />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={setSchedule.isPending}>
          {setSchedule.isPending && <Loader2 className="animate-spin" />}
          Save schedule
        </Button>
      </DialogFooter>
    </form>
  )
}
