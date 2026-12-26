import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { ExamDetailsValues, QuestionValues } from "@/schemas/exam"
import { examinerService } from "@/services/examinerService"
import type { JoinRequestStatus } from "@/types"

/** Cache keys for examiner data (see useStudentExams.ts for how keys work). */
export const examinerQueryKeys = {
  all: ["examiner"] as const,
  exams: ["examiner", "exams"] as const,
  exam: (examId: string) => ["examiner", "exams", examId] as const,
  requests: ["examiner", "requests"] as const,
  attempts: ["examiner", "attempts"] as const,
}

export function useMyExams() {
  return useQuery({ queryKey: examinerQueryKeys.exams, queryFn: examinerService.getMyExams })
}

export function useExaminerExam(examId: string) {
  return useQuery({ queryKey: examinerQueryKeys.exam(examId), queryFn: () => examinerService.getExam(examId) })
}

export function useJoinRequests() {
  return useQuery({ queryKey: examinerQueryKeys.requests, queryFn: examinerService.getJoinRequests })
}

/** Pass `live` to keep re-checking every few seconds (used by Live Monitoring). */
export function useExaminerAttempts({ live = false }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: examinerQueryKeys.attempts,
    queryFn: examinerService.getAttempts,
    refetchInterval: live ? 10_000 : false,
  })
}

/**
 * Wraps a service function in useMutation and, when it succeeds, marks ALL
 * examiner (and student) data as out of date so every screen shows the change.
 */
function useExaminerMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: examinerQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["student"] }),
      ])
    },
  })
}

export const useCreateExam = () => useExaminerMutation((values: ExamDetailsValues) => examinerService.createExam(values))

export const useUpdateExam = () =>
  useExaminerMutation(({ examId, values }: { examId: string; values: ExamDetailsValues }) =>
    examinerService.updateExam(examId, values),
  )

export const useDeleteExam = () => useExaminerMutation((examId: string) => examinerService.deleteExam(examId))

export const useSetSchedule = () =>
  useExaminerMutation(({ examId, startTime, endTime }: { examId: string; startTime: string; endTime: string }) =>
    examinerService.setSchedule(examId, { startTime, endTime }),
  )

export const usePublishExam = () => useExaminerMutation((examId: string) => examinerService.publishExam(examId))

export const useUnpublishExam = () => useExaminerMutation((examId: string) => examinerService.unpublishExam(examId))

export const useSaveQuestion = () =>
  useExaminerMutation(
    ({ examId, questionId, values }: { examId: string; questionId?: string; values: QuestionValues }) =>
      questionId
        ? examinerService.updateQuestion(examId, questionId, values)
        : examinerService.addQuestion(examId, values),
  )

export const useDeleteQuestion = () =>
  useExaminerMutation(({ examId, questionId }: { examId: string; questionId: string }) =>
    examinerService.deleteQuestion(examId, questionId),
  )

export const useMoveQuestion = () =>
  useExaminerMutation(({ examId, questionId, direction }: { examId: string; questionId: string; direction: -1 | 1 }) =>
    examinerService.moveQuestion(examId, questionId, direction),
  )

export const useDecideJoinRequest = () =>
  useExaminerMutation(
    ({ requestId, decision }: { requestId: string; decision: Extract<JoinRequestStatus, "approved" | "rejected"> }) =>
      examinerService.decideJoinRequest(requestId, decision),
  )

export const useSetResultsReleased = () =>
  useExaminerMutation(({ examId, released }: { examId: string; released: boolean }) =>
    examinerService.setResultsReleased(examId, released),
  )
