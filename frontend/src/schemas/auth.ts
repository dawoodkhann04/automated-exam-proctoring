import { z } from "zod"

/**
 * Validation rules for the auth forms, written with Zod.
 *
 * A "schema" describes what valid data looks like. React Hook Form runs it
 * when the user submits and shows the messages below next to each field.
 * The backend will check the same rules again in Phase 2 (never trust the browser).
 */

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
})

export const registerSchema = z
  .object({
    role: z.enum(["student", "examiner"], "Choose whether you are a student or an examiner."),
    name: z.string().trim().min(2, "Enter your full name."),
    email: z.email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((value) => value, "You must accept the examination policy."),
  })
  // Rules that compare two fields go here; `path` says which field shows the error.
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

/** TypeScript types generated from the schemas, so the form and rules can't drift apart. */
export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
