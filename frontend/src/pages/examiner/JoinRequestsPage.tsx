import { useState } from "react"

import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { JoinRequestList } from "@/components/examiner/JoinRequestList"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useJoinRequests, useMyExams } from "@/hooks/queries/useExaminer"
import type { JoinRequestStatus } from "@/types"

const TABS: { value: JoinRequestStatus; label: string }[] = [
  { value: "awaiting_approval", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
]

const EMPTY_TEXT: Record<JoinRequestStatus, string> = {
  awaiting_approval: "No requests waiting. You're all caught up.",
  approved: "No approved students yet.",
  rejected: "No rejected requests.",
}

/** Use case: "Accept or reject requests" (students who entered the Exam ID). */
export function JoinRequestsPage() {
  const { data: requests, isPending, isError, refetch } = useJoinRequests()
  const { data: exams } = useMyExams()
  const [tab, setTab] = useState<JoinRequestStatus>("awaiting_approval")
  const [examId, setExamId] = useState("all")

  const forExam = (requests ?? []).filter((r) => examId === "all" || r.examId === examId)
  const visible = forExam.filter((r) => r.status === tab)
  const count = (status: JoinRequestStatus) => forExam.filter((r) => r.status === status).length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Join requests" description="Approve the students who may sit each examination." />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={tab} onValueChange={(value) => setTab(value as JoinRequestStatus)}>
          <TabsList>
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                {requests && <span className="text-xs text-muted-foreground tabular-nums">{count(t.value)}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Select value={examId} onValueChange={setExamId}>
          <SelectTrigger className="w-full md:w-72" aria-label="Filter by examination">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All examinations</SelectItem>
            {exams
              ?.filter((e) => e.published)
              .map((exam) => (
                <SelectItem key={exam.id} value={exam.id}>
                  {exam.courseCode} · {exam.title}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={5} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : (
            <JoinRequestList requests={visible} showExam={examId === "all"} emptyText={EMPTY_TEXT[tab]} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
