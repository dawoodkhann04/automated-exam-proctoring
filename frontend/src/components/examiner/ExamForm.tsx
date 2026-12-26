import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { examDetailsSchema, type ExamDetailsValues } from "@/schemas/exam"

type SwitchField = "webcamRequired" | "fullScreenRequired" | "tabSwitchMonitoring"

const PROCTORING_SWITCHES: { name: SwitchField; title: string; description: string }[] = [
  { name: "webcamRequired", title: "Require webcam", description: "Students must keep their camera on." },
  { name: "fullScreenRequired", title: "Full-screen mode", description: "Record when a student leaves full screen." },
  { name: "tabSwitchMonitoring", title: "Tab monitoring", description: "Record when a student switches tab or window." },
]

interface ExamFormProps {
  defaultValues: ExamDetailsValues
  submitLabel: string
  /** Where "Cancel" goes. */
  cancelTo: string
  onSubmit: (values: ExamDetailsValues) => Promise<void>
}

/**
 * The create / edit examination form (used by both pages so they always match).
 * Questions and the schedule are managed on their own screens.
 */
export function ExamForm({ defaultValues, submitLabel, cancelTo, onSubmit }: ExamFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ExamDetailsValues>({ resolver: zodResolver(examDetailsSchema), defaultValues })

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Basic information</CardTitle>
            <CardDescription>What students see on their exam list.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field data-invalid={!!errors.title}>
                <FieldLabel htmlFor="title">Examination title</FieldLabel>
                <Input id="title" placeholder="e.g. Data Structures — Midterm" aria-invalid={!!errors.title} {...register("title")} />
                <FieldError errors={[errors.title]} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                <Field data-invalid={!!errors.courseCode}>
                  <FieldLabel htmlFor="courseCode">Course code</FieldLabel>
                  <Input id="courseCode" placeholder="CS-201" className="uppercase" aria-invalid={!!errors.courseCode} {...register("courseCode")} />
                  <FieldError errors={[errors.courseCode]} />
                </Field>
                <Field data-invalid={!!errors.courseName}>
                  <FieldLabel htmlFor="courseName">Course name</FieldLabel>
                  <Input id="courseName" placeholder="Data Structures & Algorithms" aria-invalid={!!errors.courseName} {...register("courseName")} />
                  <FieldError errors={[errors.courseName]} />
                </Field>
              </div>
              <Field data-invalid={!!errors.description}>
                <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
                <Textarea id="description" rows={3} placeholder="Topics covered, allowed materials…" aria-invalid={!!errors.description} {...register("description")} />
                <FieldError errors={[errors.description]} />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Instructions</CardTitle>
            <CardDescription>Shown to students before they start. Write one rule per line.</CardDescription>
          </CardHeader>
          <CardContent>
            <Field data-invalid={!!errors.instructions}>
              <FieldLabel htmlFor="instructions" className="sr-only">
                Instructions
              </FieldLabel>
              <Textarea id="instructions" rows={8} aria-invalid={!!errors.instructions} {...register("instructions")} />
              <FieldError errors={[errors.instructions]} />
            </Field>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Exam settings</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field data-invalid={!!errors.durationMinutes}>
                <FieldLabel htmlFor="durationMinutes">Duration (minutes)</FieldLabel>
                {/* valueAsNumber: give the form a number, not the text "60" */}
                <Input id="durationMinutes" type="number" min={5} max={300} aria-invalid={!!errors.durationMinutes} {...register("durationMinutes", { valueAsNumber: true })} />
                <FieldError errors={[errors.durationMinutes]} />
              </Field>
              <Field data-invalid={!!errors.passPercent}>
                <FieldLabel htmlFor="passPercent">Passing score (%)</FieldLabel>
                <Input id="passPercent" type="number" min={1} max={100} aria-invalid={!!errors.passPercent} {...register("passPercent", { valueAsNumber: true })} />
                <FieldDescription>Pass marks are calculated from the total marks of the questions.</FieldDescription>
                <FieldError errors={[errors.passPercent]} />
              </Field>
              <Controller
                name="releaseResultsImmediately"
                control={control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="releaseResultsImmediately">Show results immediately</FieldLabel>
                      <FieldDescription>Off: you release results yourself after reviewing.</FieldDescription>
                    </FieldContent>
                    <Switch id="releaseResultsImmediately" checked={field.value} onCheckedChange={field.onChange} />
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Proctoring</CardTitle>
            <CardDescription>Monitoring rules shown to students.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              {PROCTORING_SWITCHES.map((item) => (
                <Controller
                  key={item.name}
                  name={item.name}
                  control={control}
                  render={({ field }) => (
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel htmlFor={item.name}>{item.title}</FieldLabel>
                        <FieldDescription>{item.description}</FieldDescription>
                      </FieldContent>
                      <Switch id={item.name} checked={field.value} onCheckedChange={field.onChange} />
                    </Field>
                  )}
                />
              ))}
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button asChild variant="outline" className="flex-1">
            <Link to={cancelTo}>Cancel</Link>
          </Button>
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
