import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { monitoringService } from "@/services/monitoringService"
import type { ReviewStatus } from "@/types"

import { examinerQueryKeys } from "./useExaminer"

/** Live screens check for new events this often (the real app will use WebSockets — roadmap Iteration 2). */
export const LIVE_REFRESH_MS = 10_000

export const monitoringQueryKeys = {
  events: [...examinerQueryKeys.all, "events"] as const,
  event: (eventId: string) => [...examinerQueryKeys.all, "events", eventId] as const,
}

/** All events on my exams. Pass `live` to keep re-checking in the background. */
export function useMonitoringEvents({ live = false }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: monitoringQueryKeys.events,
    queryFn: monitoringService.getEvents,
    refetchInterval: live ? LIVE_REFRESH_MS : false,
  })
}

export function useMonitoringEvent(eventId: string) {
  return useQuery({ queryKey: monitoringQueryKeys.event(eventId), queryFn: () => monitoringService.getEvent(eventId) })
}

export function useReviewEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ eventId, status, feedback }: { eventId: string; status: Exclude<ReviewStatus, "pending">; feedback: string }) =>
      monitoringService.reviewEvent(eventId, { status, feedback }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: monitoringQueryKeys.events }),
  })
}
