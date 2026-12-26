import type { ExamFields } from "../models/Exam.js";

/**
 * Exam rules shared by every service. They match frontend/src/lib/exams.ts,
 * so "live", "pass marks" etc. mean the same thing on both sides.
 */

export type ExamStatus = "draft" | "scheduled" | "live" | "completed";

type Schedulable = Pick<ExamFields, "published" | "startTime" | "endTime">;

/** Not published → draft; before start → scheduled; during → live; after → completed. */
export function examStatus(exam: Schedulable, now = Date.now()): ExamStatus {
  if (!exam.published || !exam.startTime || !exam.endTime) return "draft";
  if (now < exam.startTime.getTime()) return "scheduled";
  if (now <= exam.endTime.getTime()) return "live";
  return "completed";
}

/** Details, questions and schedule can only change before the exam opens. */
export function isExamEditable(exam: Schedulable) {
  const status = examStatus(exam);
  return status === "draft" || status === "scheduled";
}

/** Marks needed to pass, rounded up (50% of 25 → 13). */
export function passingMarks(totalMarks: number, passPercent: number) {
  return Math.ceil((totalMarks * passPercent) / 100);
}

/** A short shareable Exam ID like "CS201-7K2P" (no 0/O or 1/I, to avoid typing mistakes). */
export function generateExamCode(courseCode: string) {
  const prefix = courseCode.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6) || "EXAM";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${prefix}-${suffix}`;
}

/** Option ids sent to the browser: "<questionId>-o1", "-o2" … */
export const optionId = (questionId: string, index: number) => `${questionId}-o${index + 1}`;
export const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];
