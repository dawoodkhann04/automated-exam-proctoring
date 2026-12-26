import { Bookmark, BookmarkCheck, Eraser } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import type { ExamQuestion } from "@/types"

interface QuestionCardProps {
  question: ExamQuestion
  totalQuestions: number
  selectedOptionId: string | undefined
  flagged: boolean
  onSelect: (optionId: string) => void
  onClear: () => void
  onToggleFlag: () => void
}

/** One multiple-choice question with its options, "mark for review" and "clear". */
export function QuestionCard({
  question,
  totalQuestions,
  selectedOptionId,
  flagged,
  onSelect,
  onClear,
  onToggleFlag,
}: QuestionCardProps) {
  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-primary">
              Question {question.number} of {totalQuestions}
            </span>
            <Badge variant="secondary">
              {question.marks} {question.marks === 1 ? "mark" : "marks"}
            </Badge>
          </div>
          <Button
            variant={flagged ? "secondary" : "ghost"}
            size="sm"
            onClick={onToggleFlag}
            aria-pressed={flagged}
            className={cn(flagged && "bg-warning/10 text-warning hover:bg-warning/20")}
          >
            {flagged ? <BookmarkCheck /> : <Bookmark />}
            {flagged ? "Marked for review" : "Mark for review"}
          </Button>
        </div>
        {/* The question text; this is the main heading of the exam page */}
        <h2 className="text-lg leading-relaxed font-medium">{question.text}</h2>
      </CardHeader>

      <CardContent className="space-y-4">
        <RadioGroup
          value={selectedOptionId ?? ""}
          onValueChange={onSelect}
          aria-label={`Answer options for question ${question.number}`}
          className="gap-3"
        >
          {question.options.map((option) => {
            const selected = option.id === selectedOptionId
            return (
              <label
                key={option.id}
                htmlFor={option.id}
                className={cn(
                  "flex cursor-pointer items-center gap-4 rounded-xl border bg-card px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-secondary/40",
                  selected && "border-primary bg-secondary ring-1 ring-primary",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold",
                    selected ? "border-primary bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {option.label}
                </span>
                <span className="flex-1 text-sm sm:text-base">{option.text}</span>
                {/* The real radio button: hidden visually but used by keyboard and screen readers */}
                <RadioGroupItem value={option.id} id={option.id} className="sr-only" />
              </label>
            )
          })}
        </RadioGroup>

        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClear} disabled={!selectedOptionId}>
            <Eraser /> Clear answer
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
