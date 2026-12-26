import type { QueryFilter } from "mongoose";
import { ExamAttempt, type AttemptDocument } from "../models/ExamAttempt.js";
import { Question } from "../models/Question.js";
import { gradeAttempt } from "./views.js";

/**
 * Extra seconds allowed after the timer ends, so an answer saved at the last
 * moment over a slow connection is still accepted.
 */
export const GRACE_MS = 30_000;

export const isExpired = (attempt: AttemptDocument, now = Date.now()) =>
  attempt.status === "in_progress" && now > attempt.endsAt.getTime() + GRACE_MS;

/**
 * Submit and mark one attempt. `auto` = the timer ran out.
 * Safe to call twice: an attempt that is already submitted is left alone.
 */
export async function finalizeAttempt(attempt: AttemptDocument, auto: boolean) {
  if (attempt.status !== "in_progress") return attempt;
  const questions = await Question.find({ _id: { $in: attempt.questionIds } });
  gradeAttempt(attempt, questions);
  attempt.status = auto ? "auto_submitted" : "submitted";
  // A late auto-submit is recorded at the moment time ran out, not when we noticed.
  attempt.submittedAt = auto ? new Date(Math.min(Date.now(), attempt.endsAt.getTime())) : new Date();
  await attempt.save();
  return attempt;
}

/**
 * If a student closed the browser and never came back, their attempt would
 * stay "in progress" forever. Before listing attempts, we auto-submit any
 * whose time (plus grace) is over, with the answers saved so far.
 */
export async function finalizeExpiredAttempts(filter: QueryFilter<AttemptDocument>) {
  const expired = await ExamAttempt.find({
    ...filter,
    status: "in_progress",
    endsAt: { $lt: new Date(Date.now() - GRACE_MS) },
  });
  for (const attempt of expired) await finalizeAttempt(attempt, true);
}
