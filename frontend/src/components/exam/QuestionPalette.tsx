import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { ExamQuestion } from "@/types"

interface QuestionPaletteProps {
  questions: ExamQuestion[]
  answers: Record<string, string>
  flagged: Set<string>
  currentIndex: number
  onJump: (index: number) => void
}

/** Grid of numbered buttons to jump to any question, coloured by status. */
export function QuestionPalette({ questions, answers, flagged, currentIndex, onJump }: QuestionPaletteProps) {
  const answeredCount = questions.filter((q) => answers[q.id]).length
  const percent = Math.round((answeredCount / questions.length) * 100)

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">Progress</span>
          <span className="text-muted-foreground tabular-nums">
            {answeredCount} / {questions.length} answered
          </span>
        </div>
        <Progress value={percent} className="h-1.5" />
      </div>

      <nav aria-label="Question navigation" className="grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const answered = !!answers[question.id]
          const isFlagged = flagged.has(question.id)
          const isCurrent = index === currentIndex
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onJump(index)}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Question ${question.number}${answered ? ", answered" : ", not answered"}${isFlagged ? ", marked for review" : ""}`}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors",
                answered
                  ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-card text-foreground hover:bg-muted",
                isCurrent && "ring-2 ring-ring ring-offset-2 ring-offset-card",
              )}
            >
              {question.number}
              {isFlagged && (
                <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-card bg-warning" />
              )}
            </button>
          )
        })}
      </nav>

      <ul className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded border border-primary bg-primary" /> Answered
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded border bg-card" /> Not answered
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-warning" /> Marked for review
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded ring-2 ring-ring" /> Current
        </li>
      </ul>
    </div>
  )
}
