import { useCallback, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { studentQueryKeys } from "@/hooks/queries/useStudentExams"
import { examService } from "@/services/examService"
import type { ExamAttempt, ExamSession } from "@/types"

export type SaveStatus = "idle" | "saving" | "saved" | "error"

/**
 * All the "brain" of the exam page, kept out of the UI components:
 * - the student's answers and flagged questions
 * - auto-saving every answer to the server, in order, with retry
 * - submitting (by the student, or automatically when time runs out)
 */
export function useExamAttempt(session: ExamSession) {
  const queryClient = useQueryClient()

  // Start from what the server already has (so a refresh keeps the answers).
  const [answers, setAnswers] = useState<Record<string, string>>(session.answers)
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set(session.flagged))

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle")
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  /*
   * useRef stores values that survive re-renders WITHOUT causing one.
   * - saveQueue: a chain of promises, so saves always happen in the order
   *   the student clicked (a slow early save can't overwrite a newer answer).
   * - pendingCount: how many saves are still running.
   * - unsaved: answers that failed to save, to send again on retry.
   * - submitted: guard so the exam can never be submitted twice.
   */
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const pendingCount = useRef(0)
  const unsaved = useRef(new Map<string, string | null>())
  const submitted = useRef(false)

  const queueSave = useCallback(
    (questionId: string, optionId: string | null) => {
      pendingCount.current++
      setSaveStatus("saving")
      saveQueue.current = saveQueue.current.then(async () => {
        try {
          await examService.saveAnswer(session.attemptId, questionId, optionId)
          unsaved.current.delete(questionId)
        } catch {
          unsaved.current.set(questionId, optionId)
        } finally {
          pendingCount.current--
          if (pendingCount.current === 0) {
            if (unsaved.current.size > 0) {
              setSaveStatus("error")
            } else {
              setSaveStatus("saved")
              setLastSavedAt(new Date())
            }
          }
        }
      })
    },
    [session.attemptId],
  )

  /** Choose an option (or pass null to clear the answer). */
  const selectAnswer = useCallback(
    (questionId: string, optionId: string | null) => {
      if (submitted.current) return
      setAnswers((prev) => {
        const next = { ...prev }
        if (optionId) next[questionId] = optionId
        else delete next[questionId]
        return next
      })
      queueSave(questionId, optionId)
    },
    [queueSave],
  )

  /** Send every answer that failed to save again. */
  const retryFailedSaves = useCallback(() => {
    for (const [questionId, optionId] of unsaved.current) {
      queueSave(questionId, optionId)
    }
  }, [queueSave])

  const toggleFlag = useCallback(
    (questionId: string) => {
      const nowFlagged = !flagged.has(questionId)
      setFlagged((prev) => {
        const next = new Set(prev)
        if (nowFlagged) next.add(questionId)
        else next.delete(questionId)
        return next
      })
      void examService.setFlag(session.attemptId, questionId, nowFlagged) // "void" = we don't wait for it
    },
    [flagged, session.attemptId],
  )

  /** Submit the attempt. Returns the marked attempt, or null if it failed. */
  const submit = useCallback(
    async (auto: boolean): Promise<ExamAttempt | null> => {
      if (submitted.current) return null
      submitted.current = true
      setIsSubmitting(true)
      setSubmitError(null)
      try {
        retryFailedSaves()
        await saveQueue.current // make sure the last answers reached the server first
        const attempt = await examService.submitAttempt(session.attemptId, auto)
        // Exam lists, results and history have all changed → reload them next time.
        await queryClient.invalidateQueries({ queryKey: studentQueryKeys.all })
        return attempt
      } catch (error) {
        submitted.current = false // allow trying again
        setSubmitError(error instanceof Error ? error.message : "Submission failed. Please try again.")
        return null
      } finally {
        setIsSubmitting(false)
      }
    },
    [queryClient, retryFailedSaves, session.attemptId],
  )

  return {
    answers,
    flagged,
    answeredCount: Object.keys(answers).length,
    saveStatus,
    lastSavedAt,
    selectAnswer,
    toggleFlag,
    retryFailedSaves,
    submit,
    isSubmitting,
    submitError,
  }
}
