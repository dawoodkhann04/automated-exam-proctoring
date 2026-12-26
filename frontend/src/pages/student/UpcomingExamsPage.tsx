import { CalendarDays } from "lucide-react"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton } from "@/components/common/Skeletons"
import { ExamCard } from "@/components/student/ExamCard"
import { useUpcomingExams } from "@/hooks/queries/useStudentExams"
import type { StudentExam } from "@/types"

/** Group exams under headings like "This week" and "Later". */
function groupByWeek(exams: StudentExam[]) {
  const weekFromNow = Date.now() + 7 * 24 * 60 * 60 * 1000
  return [
    { title: "Next 7 days", exams: exams.filter((e) => new Date(e.startTime).getTime() <= weekFromNow) },
    { title: "Later", exams: exams.filter((e) => new Date(e.startTime).getTime() > weekFromNow) },
  ].filter((group) => group.exams.length > 0)
}

export function UpcomingExamsPage() {
  const upcoming = useUpcomingExams()

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Upcoming examinations" description="Scheduled exams, in the order they open." />

      {upcoming.isPending ? (
        <CardGridSkeleton count={3} />
      ) : upcoming.isError ? (
        <ErrorState onRetry={() => upcoming.refetch()} />
      ) : upcoming.data.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming examinations"
          description="Scheduled exams you have joined will appear here."
        />
      ) : (
        groupByWeek(upcoming.data).map((group) => (
          <section key={group.title} className="space-y-4">
            <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{group.title}</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.exams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} variant="upcoming" />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
