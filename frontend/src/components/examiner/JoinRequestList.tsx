import { Check, Loader2, UserPlus, X } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/common/EmptyState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useDecideJoinRequest } from "@/hooks/queries/useExaminer"
import { formatRelative } from "@/lib/format"
import { getInitials } from "@/lib/user"
import type { JoinRequestView } from "@/types"

interface JoinRequestListProps {
  requests: JoinRequestView[]
  /** Show which exam each request is for (off on a single exam's page). */
  showExam?: boolean
  emptyText?: string
}

/** Students asking to join exams, with Approve / Reject buttons for pending ones. */
export function JoinRequestList({ requests, showExam = true, emptyText = "No join requests." }: JoinRequestListProps) {
  const decide = useDecideJoinRequest()

  if (requests.length === 0) {
    return <EmptyState icon={UserPlus} title={emptyText} />
  }

  function handleDecision(request: JoinRequestView, decision: "approved" | "rejected") {
    decide.mutate(
      { requestId: request.id, decision },
      {
        onSuccess: () =>
          toast.success(decision === "approved" ? "Request approved" : "Request rejected", {
            description: `${request.studentName} · ${request.examTitle}`,
          }),
        onError: (error) => toast.error(error.message),
      },
    )
  }

  // The request currently being saved (to show a spinner on just that row).
  const busyId = decide.isPending ? decide.variables?.requestId : null

  return (
    <ul className="divide-y">
      {requests.map((request) => (
        <li key={request.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
          <Avatar className="size-9">
            <AvatarFallback className="bg-muted text-xs">{getInitials(request.studentName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{request.studentName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {request.registrationNo} · {request.studentEmail}
              {showExam && ` · ${request.examTitle}`} · {formatRelative(request.requestedAt)}
            </p>
          </div>
          {request.status === "awaiting_approval" ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDecision(request, "rejected")}
                disabled={busyId === request.id}
                aria-label={`Reject ${request.studentName}`}
              >
                <X /> Reject
              </Button>
              <Button
                size="sm"
                onClick={() => handleDecision(request, "approved")}
                disabled={busyId === request.id}
                aria-label={`Approve ${request.studentName}`}
              >
                {busyId === request.id ? <Loader2 className="animate-spin" /> : <Check />} Approve
              </Button>
            </div>
          ) : (
            <StatusBadge status={request.status} />
          )}
        </li>
      ))}
    </ul>
  )
}
