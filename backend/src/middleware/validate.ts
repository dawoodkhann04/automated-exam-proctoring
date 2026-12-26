import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

/**
 * Checks req.body against a Zod schema before the controller runs.
 * On failure it replies 400 with one message per field, e.g.
 * { errors: { email: "Enter a valid email address." } }.
 * On success req.body is replaced by the cleaned data (trimmed, extra fields removed).
 */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join(".") || "body";
        errors[field] ??= issue.message;
      }
      return next(new AppError(400, "Please correct the highlighted fields.", errors));
    }
    req.body = result.data;
    next();
  };
