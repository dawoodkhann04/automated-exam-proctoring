import { useState } from "react"
import { BookOpen, Search } from "lucide-react"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ExamCard } from "@/components/student/ExamCard"
import { JoinExamDialog } from "@/components/student/JoinExamDialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { useAvailableExams, usePendingRequests } from "@/hooks/queries/useStudentExams"
import { formatDateTime } from "@/lib/format"
import type { StudentExam } from "@/types"

/** Case-insensitive match on title, course code or course name. */
function matchesSearch(exam: StudentExam, search: string) {
  const text = `${exam.title} ${exam.courseCode} ${exam.courseName}`.toLowerCase()
  return text.includes(search.trim().toLowerCase())
}

export function AvailableExamsPage() {
  const [search, setSearch] = useState("")
  const available = useAvailableExams()
  const pending = usePendingRequests()

  const filtered = available.data?.filter((exam) => matchesSearch(exam, search)) ?? []

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Available examinations"
        description="Exams you are approved for that are open right now."
        actions={<JoinExamDialog />}
      />

      <InputGroup className="max-w-sm bg-card">
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          placeholder="Search by exam or course…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search examinations"
        />
      </InputGroup>

      {available.isPending ? (
        <CardGridSkeleton count={3} />
      ) : available.isError ? (
        <ErrorState onRetry={() => available.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={search ? "No exams match your search" : "No exams open right now"}
          description={
            search
              ? "Try a different exam title or course code."
              : "Use “Join with Exam ID” to request access to an examination."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((exam) => (
            <ExamCard key={exam.id} exam={exam} variant="available" />
          ))}
        </div>
      )}

      {/* Join requests waiting for the examiner */}
      {pending.data && pending.data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Pending join requests</CardTitle>
            <CardDescription>Your examiner must accept these before you can take them.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {pending.data.map((exam) => (
                <li key={exam.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{exam.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {exam.courseCode} · Exam ID <span className="font-mono">{exam.code}</span> ·{" "}
                      {formatDateTime(exam.startTime)}
                    </p>
                  </div>
                  <StatusBadge status="awaiting_approval" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
