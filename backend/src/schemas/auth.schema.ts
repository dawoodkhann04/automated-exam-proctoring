import { z } from "zod";
import { USER_ROLES } from "../models/User.js";

/**
 * The same rules as the frontend forms (frontend/src/schemas/auth.ts and account.ts).
 * The browser checks them for a nice user experience; the server checks them
 * again because anyone can send a request without using our website.
 */

const email = z.email("Enter a valid email address.").trim().toLowerCase();

const strongPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

const name = z.string().trim().min(2, "Enter your full name.").max(100, "Name is too long.");

export const registerSchema = z.object({
  name,
  email,
  password: strongPassword,
  role: z.enum(USER_ROLES, "Choose whether you are a student or an examiner."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const updateProfileSchema = z.object({
  name,
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{7,20}$/, "Enter a valid phone number.")
    .or(z.literal(""))
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: strongPassword,
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a password different from your current one.",
    path: ["newPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
