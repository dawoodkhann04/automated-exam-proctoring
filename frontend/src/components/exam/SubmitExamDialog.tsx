import { AlertCircle, Loader2 } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

interface SubmitExamDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  answeredCount: number
  totalQuestions: number
  flaggedCount: number
  isSubmitting: boolean
  error: string | null
  onConfirm: () => void
}

/** "Are you sure?" popup before submitting, with a summary of what's unanswered. */
export function SubmitExamDialog({
  open,
  onOpenChange,
  answeredCount,
  totalQuestions,
  flaggedCount,
  isSubmitting,
  error,
  onConfirm,
}: SubmitExamDialogProps) {
  const unanswered = totalQuestions - answeredCount

  const summary = [
    { label: "Answered", value: answeredCount, className: "text-primary" },
    { label: "Not answered", value: unanswered, className: unanswered > 0 ? "text-destructive" : "" },
    { label: "Marked for review", value: flaggedCount, className: flaggedCount > 0 ? "text-warning" : "" },
  ]

  return (
    // While submitting, ignore attempts to close the popup.
    <AlertDialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Submit your examination?</AlertDialogTitle>
          <AlertDialogDescription>
            After submitting you can&apos;t change any answers.
            {unanswered > 0 && ` You still have ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid grid-cols-3 gap-3">
          {summary.map((item) => (
            <div key={item.label} className="rounded-lg border p-3 text-center">
              <p className={`text-xl font-semibold tabular-nums ${item.className}`}>{item.value}</p>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>Keep working</AlertDialogCancel>
          {/* A normal Button (not AlertDialogAction) so the popup stays open while submitting */}
          <Button onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {isSubmitting ? "Submitting…" : "Submit examination"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
