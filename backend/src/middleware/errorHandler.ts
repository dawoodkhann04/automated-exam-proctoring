import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

/** Any URL that no route matched. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * The single place where every error becomes a JSON response.
 * All responses share one shape: { success: false, message, errors? }.
 * Unexpected errors are logged but their details are hidden from the user.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message, errors: err.details });
    return;
  }

  // Body that is not valid JSON (thrown by express.json()).
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Request body must be valid JSON." });
    return;
  }

  // A malformed id in the URL, e.g. /exams/abc.
  if (err?.name === "CastError") {
    res.status(404).json({ success: false, message: "Not found." });
    return;
  }

  // Data that broke a database rule (normally caught earlier by validate()).
  if (err?.name === "ValidationError") {
    res.status(400).json({ success: false, message: "Some of the data is not valid." });
    return;
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message: "Something went wrong on the server.",
    ...(env.NODE_ENV === "development" && { debug: String(err?.message ?? err) }),
  });
};
