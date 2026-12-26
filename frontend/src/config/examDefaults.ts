import type { ExamDetailsValues } from "@/schemas/exam"
import type { ManagedExam } from "@/types"

/** Starting values for the "Create examination" form. The examiner can change all of them. */
export const DEFAULT_INSTRUCTIONS = [
  "You have one attempt. Once you submit, you cannot change your answers.",
  "The timer starts as soon as you click Start Examination and cannot be paused.",
  "Your answers are saved automatically. If the timer reaches zero, the exam is submitted automatically.",
  "Keep your face clearly visible to the webcam for the whole examination.",
  "Do not switch tabs, minimise the browser or open other applications.",
  "Mobile phones, notes, books and other people are not allowed in the room.",
  "Suspicious activity is recorded for review by your examiner. It does not automatically fail you.",
]

export const DEFAULT_EXAM_VALUES: ExamDetailsValues = {
  title: "",
  courseCode: "",
  courseName: "",
  description: "",
  durationMinutes: 60,
  passPercent: 50,
  instructions: DEFAULT_INSTRUCTIONS.join("\n"),
  webcamRequired: true,
  fullScreenRequired: true,
  tabSwitchMonitoring: true,
  releaseResultsImmediately: false,
}

/** Fill the edit form from a saved exam. */
export function examToFormValues(exam: ManagedExam): ExamDetailsValues {
  return {
    title: exam.title,
    courseCode: exam.courseCode,
    courseName: exam.courseName,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    passPercent: exam.passPercent,
    instructions: exam.instructions.join("\n"),
    ...exam.proctoring,
    releaseResultsImmediately: exam.releaseResultsImmediately,
  }
}
