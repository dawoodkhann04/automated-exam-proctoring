import { useState } from "react"
import { FileSearch } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EventTypeLabel } from "@/components/proctoring/EventTypeLabel"
import { EvidenceSnapshot } from "@/components/proctoring/EvidenceSnapshot"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SEVERITY_RANK } from "@/config/monitoring"
import { useMonitoringEvents } from "@/hooks/queries/useMonitoring"
import { formatRelative } from "@/lib/format"
import type { MonitoringEvent } from "@/types"

type Tab = "pending" | "reviewed"

/** Pending first by severity (high → low), then oldest first, so the worst waits least. */
function queueOrder(a: MonitoringEvent, b: MonitoringEvent) {
  return (
    SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )
}

/** The review queue: every event with its evidence, waiting for a decision. */
export function EvidenceReviewPage() {
  const { data: events, isPending, isError, refetch } = useMonitoringEvents()
  const [tab, setTab] = useState<Tab>("pending")

  const pending = (events ?? []).filter((e) => e.review.status === "pending").sort(queueOrder)
  const reviewed = (events ?? [])
    .filter((e) => e.review.status !== "pending")
    .sort((a, b) => new Date(b.review.reviewedAt ?? 0).getTime() - new Date(a.review.reviewedAt ?? 0).getTime())
  const visible = tab === "pending" ? pending : reviewed

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Evidence review"
        description="Look at each flagged event and decide whether it is a real concern."
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList>
          <TabsTrigger value="pending">
            To review {events && <span className="text-xs text-muted-foreground tabular-nums">{pending.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="reviewed">
            Reviewed {events && <span className="text-xs text-muted-foreground tabular-nums">{reviewed.length}</span>}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isPending ? (
        <CardGridSkeleton count={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title={tab === "pending" ? "Nothing to review" : "No reviewed events yet"}
          description={tab === "pending" ? "All flagged events have a decision." : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((event) => (
            <Link key={event.id} to={`/examiner/evidence/${event.id}`} className="group">
              <Card className="h-full gap-3 py-4 transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
                <CardContent className="space-y-3 px-4">
                  <EvidenceSnapshot event={event} compact />
                  <div className="flex items-start justify-between gap-2">
                    <EventTypeLabel type={event.eventType} severity={event.severity} details={event.studentName} />
                    <StatusBadge status={tab === "pending" ? event.severity : event.review.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {event.examTitle} · {formatRelative(event.timestamp)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
