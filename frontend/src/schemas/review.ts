import { z } from "zod"

/** Examiner's decision on one monitoring event (FR-19, FR-20). */
export const reviewSchema = z.object({
  status: z.enum(["confirmed", "dismissed"], "Choose a decision."),
  feedback: z
    .string()
    .trim()
    .min(5, "Explain your decision in a few words (at least 5 characters).")
    .max(500, "Keep feedback under 500 characters."),
})

export type ReviewValues = z.infer<typeof reviewSchema>
