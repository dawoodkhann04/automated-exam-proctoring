import { z } from "zod"

/**
 * Validation rules for the examiner's forms.
 * The backend will check the same rules again in Phase 3.
 */

/** Create / edit examination: details and settings (questions and schedule are separate). */
export const examDetailsSchema = z.object({
  title: z.string().trim().min(3, "Enter a title of at least 3 characters.").max(120),
  courseCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2,5}-?\d{3}$/, "Use a course code like CS-201."),
  courseName: z.string().trim().min(2, "Enter the course name."),
  description: z.string().trim().max(500, "Keep the description under 500 characters."),
  durationMinutes: z
    .number("Enter the duration in minutes.")
    .int("Use whole minutes.")
    .min(5, "At least 5 minutes.")
    .max(300, "At most 300 minutes (5 hours)."),
  passPercent: z.number("Enter a percentage.").int().min(1, "At least 1%.").max(100, "At most 100%."),
  /** One instruction per line in the text box. */
  instructions: z.string().trim(),
  webcamRequired: z.boolean(),
  fullScreenRequired: z.boolean(),
  tabSwitchMonitoring: z.boolean(),
  releaseResultsImmediately: z.boolean(),
})

export type ExamDetailsValues = z.infer<typeof examDetailsSchema>

/** Add / edit one multiple-choice question. */
export const questionSchema = z
  .object({
    text: z.string().trim().min(5, "Write the question (at least 5 characters)."),
    options: z
      .array(z.object({ text: z.string().trim().min(1, "Option can't be empty.") }))
      .min(2, "Add at least 2 options.")
      .max(6, "Use at most 6 options."),
    correctIndex: z.number().int().min(0, "Choose the correct answer."),
    marks: z.number("Enter the marks.").int("Use whole marks.").min(1, "At least 1 mark.").max(20, "At most 20 marks."),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "Choose the correct answer.",
    path: ["correctIndex"],
  })
  .refine(
    (q) => {
      // Empty options already have their own error, so only compare the filled-in ones.
      const filled = q.options.map((o) => o.text.trim().toLowerCase()).filter(Boolean)
      return new Set(filled).size === filled.length
    },
    {
      message: "Two options have the same text.",
      path: ["options"],
    },
  )

export type QuestionValues = z.infer<typeof questionSchema>

/**
 * Exam window. Built per exam because it needs the exam's duration:
 * the window must be at least as long as the exam itself.
 * Values come from <input type="datetime-local">, e.g. "2027-01-12T10:00".
 */
export function makeScheduleSchema(durationMinutes: number) {
  return z
    .object({
      start: z.string().min(1, "Choose when the exam opens."),
      end: z.string().min(1, "Choose when the exam closes."),
    })
    .refine((v) => new Date(v.start).getTime() > Date.now(), {
      message: "The opening time must be in the future.",
      path: ["start"],
    })
    .refine((v) => new Date(v.end).getTime() > new Date(v.start).getTime(), {
      message: "The closing time must be after the opening time.",
      path: ["end"],
    })
    .refine((v) => new Date(v.end).getTime() - new Date(v.start).getTime() >= durationMinutes * 60_000, {
      message: `The window must be at least as long as the exam (${durationMinutes} min).`,
      path: ["end"],
    })
}

export type ScheduleValues = z.infer<ReturnType<typeof makeScheduleSchema>>
