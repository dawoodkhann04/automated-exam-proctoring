import { useState } from "react"
import { ArrowRight, CheckCircle2, FileQuestion, Search } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useMyExams } from "@/hooks/queries/useExaminer"

/**
 * Every question across all of the examiner's exams, searchable in one place.
 * Questions belong to an exam (see docs/database-design.md), so editing
 * happens on that exam's Questions page.
 */
export function QuestionBankPage() {
  const { data: exams, isPending, isError, refetch } = useMyExams()
  const [search, setSearch] = useState("")

  const term = search.trim().toLowerCase()
  const groups = (exams ?? [])
    .map((exam) => ({
      exam,
      questions: exam.questions.filter(
        (q) => term === "" || q.text.toLowerCase().includes(term) || q.options.some((o) => o.toLowerCase().includes(term)),
      ),
    }))
    .filter((group) => group.questions.length > 0)
  const total = exams?.reduce((sum, e) => sum + e.questions.length, 0) ?? 0
  const matching = groups.reduce((sum, g) => sum + g.questions.length, 0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Question bank" description="All questions from your examinations in one place." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {exams ? (term ? `${matching} of ${total} questions match` : `${total} questions in ${exams.length} examinations`) : " "}
        </p>
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions or answers"
            className="pl-8"
            aria-label="Search questions"
          />
        </div>
      </div>

      {isPending ? (
        <ListSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={term ? Search : FileQuestion}
          title={term ? "No matching questions" : "No questions yet"}
          description={term ? "Try different words." : "Questions you add to your examinations appear here."}
        />
      ) : (
        groups.map(({ exam, questions }) => (
          <Card key={exam.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2 font-semibold">
                {exam.title} <StatusBadge status={exam.status} />
              </CardTitle>
              <CardDescription>
                {exam.courseCode} · {questions.length} {questions.length === 1 ? "question" : "questions"}
              </CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm">
                  <Link to={`/examiner/exams/${exam.id}/questions`}>
                    Open <ArrowRight />
                  </Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {questions.map((q) => (
                  <li key={q.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
                    <p className="flex-1 text-sm">{q.text}</p>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs text-success">
                        <CheckCircle2 className="size-3.5" />
                        {q.options[q.correctIndex]}
                      </span>
                      <Badge variant="outline">{q.marks}m</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
