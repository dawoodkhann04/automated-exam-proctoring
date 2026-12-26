import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { examService } from "@/services/examService"

/**
 * Data hooks for the student portal, built on TanStack Query.
 *
 * useQuery() calls the service, remembers (caches) the answer and gives the
 * page `data`, `isPending` (still loading) and `isError` — so pages don't
 * need their own useEffect + useState loading code.
 *
 * Each query has a "key" (like a name for the cached data). Related keys
 * share a prefix so we can refresh them together after a change.
 */
export const studentQueryKeys = {
  all: ["student"] as const,
  exams: ["student", "exams"] as const,
  available: ["student", "exams", "available"] as const,
  upcoming: ["student", "exams", "upcoming"] as const,
  pending: ["student", "exams", "pending"] as const,
  exam: (examId: string) => ["student", "exams", "detail", examId] as const,
  attempts: ["student", "attempts"] as const,
  attempt: (attemptId: string) => ["student", "attempts", attemptId] as const,
}

export function useAvailableExams() {
  return useQuery({ queryKey: studentQueryKeys.available, queryFn: examService.getAvailableExams })
}

export function useUpcomingExams() {
  return useQuery({ queryKey: studentQueryKeys.upcoming, queryFn: examService.getUpcomingExams })
}

export function usePendingRequests() {
  return useQuery({ queryKey: studentQueryKeys.pending, queryFn: examService.getPendingRequests })
}

export function useStudentExam(examId: string) {
  return useQuery({ queryKey: studentQueryKeys.exam(examId), queryFn: () => examService.getExamById(examId) })
}

export function useAttempts() {
  return useQuery({ queryKey: studentQueryKeys.attempts, queryFn: examService.getAttempts })
}

export function useAttempt(attemptId: string) {
  return useQuery({
    queryKey: studentQueryKeys.attempt(attemptId),
    queryFn: () => examService.getAttemptById(attemptId),
  })
}

/** "Join exam with Exam ID". After success, reload every exam list. */
export function useJoinExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: examService.requestToJoin,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentQueryKeys.exams }),
  })
}
