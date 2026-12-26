import { useState, type ReactNode } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, CheckCircle2, FileSearch, Info, Loader2, XCircle } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"

import { BackLink } from "@/components/common/BackLink"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { CardGridSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EventTypeLabel } from "@/components/proctoring/EventTypeLabel"
import { EvidenceSnapshot } from "@/components/proctoring/EvidenceSnapshot"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { EVENT_TYPES, SOURCE_LABELS } from "@/config/monitoring"
import { useMonitoringEvent, useMonitoringEvents, useReviewEvent } from "@/hooks/queries/useMonitoring"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { reviewSchema, type ReviewValues } from "@/schemas/review"
import type { MonitoringEvent } from "@/types"

/** /examiner/evidence/:eventId — look at one event and record a decision. */
export function EvidenceDetailPage() {
  const { eventId = "" } = useParams()
  const { data: event, isPending, isError, refetch } = useMonitoringEvent(eventId)

  return (
    <div className="flex flex-col gap-6">
      <BackLink to="/examiner/evidence">Back to evidence review</BackLink>
      {isPending ? (
        <CardGridSkeleton count={2} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !event ? (
        <EmptyState icon={FileSearch} title="Event not found" />
      ) : (
        // key: start fresh (e.g. close the edit form) when moving to another event
        <EventDetail key={event.id} event={event} />
      )}
    </div>
  )
}

function EventDetail({ event }: { event: MonitoringEvent }) {
  const { data: allEvents } = useMonitoringEvents()
  const [editing, setEditing] = useState(event.review.status === "pending")
  const info = EVENT_TYPES[event.eventType]

  // Everything flagged in the same attempt, oldest first — context for the decision.
  const timeline = (allEvents ?? [])
    .filter((e) => e.attemptId === event.attemptId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  const nextPending = (allEvents ?? []).find((e) => e.review.status === "pending" && e.id !== event.id)

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={event.severity} />
            <StatusBadge status={event.review.status} />
            {event.isDemo && <Badge variant="outline">DEMO data</Badge>}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{info.label}</h1>
          <p className="text-sm text-muted-foreground">
            {event.studentName} ({event.registrationNo}) · {event.examTitle}
          </p>
        </div>
        {nextPending && (
          <Button asChild variant="outline">
            <Link to={`/examiner/evidence/${nextPending.id}`}>
              Next to review <ArrowRight />
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">Evidence</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <EvidenceSnapshot event={event} />
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <Detail label="What happened">{event.details}</Detail>
                <Detail label="When">{formatDateTime(event.timestamp)}</Detail>
                <Detail label="Detected by">
                  {SOURCE_LABELS[event.source]} ({info.requirement})
                </Detail>
                <Detail label="Rule">{info.description}</Detail>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">Timeline for this attempt</CardTitle>
              <CardDescription>All events flagged for {event.studentName} in this exam.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-4 border-l pl-5">
                {timeline.map((e) => (
                  <li key={e.id} className="relative">
                    <span
                      className={cn(
                        "absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card",
                        e.id === event.id ? "bg-primary" : "bg-muted-foreground/40",
                      )}
                    />
                    <Link
                      to={`/examiner/evidence/${e.id}`}
                      className={cn("-mx-2 block rounded-md px-2 py-1 hover:bg-muted", e.id === event.id && "bg-muted")}
                      aria-current={e.id === event.id ? "true" : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <EventTypeLabel type={e.eventType} severity={e.severity} details={e.details} />
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          {new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="font-semibold">Your review</CardTitle>
            <CardDescription>Confirm if this is a genuine concern, or dismiss it.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {editing ? (
              <ReviewForm event={event} onSaved={() => setEditing(false)} />
            ) : (
              <SavedReview event={event} onChange={() => setEditing(true)} />
            )}
            <Alert>
              <Info />
              <AlertDescription>
                The system never decides misconduct on its own. Confirming only records your judgement for the
                report.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function SavedReview({ event, onChange }: { event: MonitoringEvent; onChange: () => void }) {
  const confirmed = event.review.status === "confirmed"
  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg border p-3 text-sm font-medium",
          confirmed ? "border-destructive/30 bg-destructive/5 text-destructive" : "bg-muted/50",
        )}
      >
        {confirmed ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4 text-muted-foreground" />}
        {confirmed ? "Confirmed as a concern" : "Dismissed — not a concern"}
      </div>
      <p className="text-sm">{event.review.feedback}</p>
      <p className="text-xs text-muted-foreground">
        {event.review.reviewerName} · {event.review.reviewedAt && formatDateTime(event.review.reviewedAt)}
      </p>
      <Button variant="outline" size="sm" onClick={onChange}>
        Change decision
      </Button>
    </div>
  )
}

function ReviewForm({ event, onSaved }: { event: MonitoringEvent; onSaved: () => void }) {
  const reviewEvent = useReviewEvent()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues:
      event.review.status === "pending"
        ? { status: undefined, feedback: "" }
        : { status: event.review.status, feedback: event.review.feedback },
  })

  function onSubmit(values: ReviewValues) {
    reviewEvent.mutate(
      { eventId: event.id, ...values },
      {
        onSuccess: () => {
          toast.success(values.status === "confirmed" ? "Event confirmed" : "Event dismissed")
          onSaved()
        },
        onError: (error) => toast.error(error.message),
      },
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          name="status"
          control={control}
          render={({ field }) => (
            <FieldSet data-invalid={!!errors.status}>
              <FieldLegend variant="label">Decision</FieldLegend>
              <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="gap-2">
                <DecisionOption
                  value="confirmed"
                  title="Confirm concern"
                  description="The evidence shows suspicious behaviour."
                  selected={field.value === "confirmed"}
                />
                <DecisionOption
                  value="dismissed"
                  title="Dismiss"
                  description="False alarm or harmless behaviour."
                  selected={field.value === "dismissed"}
                />
              </RadioGroup>
              <FieldError errors={[errors.status]} />
            </FieldSet>
          )}
        />
        <Field data-invalid={!!errors.feedback}>
          <FieldLabel htmlFor="feedback">Feedback</FieldLabel>
          <Textarea
            id="feedback"
            rows={4}
            placeholder="e.g. A second person is visible beside the student."
            aria-invalid={!!errors.feedback}
            {...register("feedback")}
          />
          <FieldError errors={[errors.feedback]} />
        </Field>
        <Button type="submit" disabled={reviewEvent.isPending}>
          {reviewEvent.isPending && <Loader2 className="animate-spin" />}
          Save review
        </Button>
      </FieldGroup>
    </form>
  )
}

function DecisionOption({
  value,
  title,
  description,
  selected,
}: {
  value: string
  title: string
  description: string
  selected: boolean
}) {
  return (
    <label
      htmlFor={`decision-${value}`}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
        selected && "border-primary bg-primary/5",
      )}
    >
      <RadioGroupItem value={value} id={`decision-${value}`} className="mt-0.5" />
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </label>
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
