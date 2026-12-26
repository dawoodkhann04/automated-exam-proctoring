import { z } from "zod";
import { BROWSER_EVENT_TYPES } from "../utils/monitoringRules.js";

/**
 * Same rules as the examiner and student forms in the frontend
 * (frontend/src/schemas/exam.ts and JoinExamDialog), checked again here.
 */

export const examDetailsSchema = z.object({
  title: z.string().trim().min(3, "Enter a title of at least 3 characters.").max(120),
  courseCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2,5}-?\d{3}$/, "Use a course code like CS-201."),
  courseName: z.string().trim().min(2, "Enter the course name.").max(120),
  description: z.string().trim().max(500, "Keep the description under 500 characters.").default(""),
  durationMinutes: z.number().int("Use whole minutes.").min(5, "At least 5 minutes.").max(300, "At most 300 minutes (5 hours)."),
  passPercent: z.number().int().min(1, "At least 1%.").max(100, "At most 100%."),
  /** One instruction per line. */
  instructions: z.string().trim().max(5000).default(""),
  webcamRequired: z.boolean(),
  fullScreenRequired: z.boolean(),
  tabSwitchMonitoring: z.boolean(),
  releaseResultsImmediately: z.boolean(),
});

export const questionSchema = z
  .object({
    text: z.string().trim().min(5, "Write the question (at least 5 characters).").max(2000),
    options: z
      .array(z.object({ text: z.string().trim().min(1, "Option can't be empty.").max(500) }))
      .min(2, "Add at least 2 options.")
      .max(6, "Use at most 6 options."),
    correctIndex: z.number().int().min(0, "Choose the correct answer."),
    marks: z.number().int("Use whole marks.").min(1, "At least 1 mark.").max(20, "At most 20 marks."),
  })
  .refine((q) => q.correctIndex < q.options.length, { message: "Choose the correct answer.", path: ["correctIndex"] })
  .refine(
    (q) => {
      const texts = q.options.map((o) => o.text.toLowerCase());
      return new Set(texts).size === texts.length;
    },
    { message: "Two options have the same text.", path: ["options"] },
  );

export const scheduleSchema = z
  .object({
    startTime: z.iso.datetime({ offset: true, message: "Choose when the exam opens." }),
    endTime: z.iso.datetime({ offset: true, message: "Choose when the exam closes." }),
  })
  .refine((v) => new Date(v.startTime).getTime() > Date.now(), {
    message: "The opening time must be in the future.",
    path: ["startTime"],
  })
  .refine((v) => new Date(v.endTime).getTime() > new Date(v.startTime).getTime(), {
    message: "The closing time must be after the opening time.",
    path: ["endTime"],
  });

export const moveQuestionSchema = z.object({ direction: z.union([z.literal(-1), z.literal(1)]) });
export const releaseResultsSchema = z.object({ released: z.boolean() });
export const decideRequestSchema = z.object({
  decision: z.enum(["approved", "rejected"], "Choose approve or reject."),
});

/* Student side */
export const joinExamSchema = z.object({
  code: z.string().trim().min(4, "Enter the Exam ID your examiner shared with you.").max(20).toUpperCase(),
});
export const saveAnswerSchema = z.object({ optionId: z.string().max(100).nullable() });
export const setFlagSchema = z.object({ flagged: z.boolean() });
export const submitAttemptSchema = z.object({ auto: z.boolean().default(false) });

export const browserEventSchema = z.object({
  eventType: z.enum(BROWSER_EVENT_TYPES, "Unknown event type."),
  details: z.string().trim().max(300).default(""),
});

/** Examiner's decision on one monitoring event (FR-19, FR-20). */
export const reviewEventSchema = z.object({
  status: z.enum(["confirmed", "dismissed"], "Choose a decision."),
  feedback: z
    .string()
    .trim()
    .min(5, "Explain your decision in a few words (at least 5 characters).")
    .max(500, "Keep feedback under 500 characters."),
});

export type ExamDetailsInput = z.infer<typeof examDetailsSchema>;
export type QuestionInput = z.infer<typeof questionSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
