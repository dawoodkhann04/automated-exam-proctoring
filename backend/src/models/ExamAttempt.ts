import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";

export const ATTEMPT_STATUSES = ["in_progress", "submitted", "auto_submitted"] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

/**
 * One student's sitting of one exam (docs: ExamAttempts collection).
 *
 * - endsAt is fixed by the SERVER when the attempt starts, so refreshing the
 *   page or changing the computer clock can't add time.
 * - questionIds keeps the question order the student saw.
 * - answers: questionId → chosen optionId (e.g. "<questionId>-o2").
 * - The marks are calculated and stored when the attempt is submitted.
 */
const attemptSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: "Exam", required: true, index: true },
    studentId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ATTEMPT_STATUSES, default: "in_progress" },
    startedAt: { type: Date, default: Date.now },
    endsAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    questionIds: [{ type: Types.ObjectId, ref: "Question" }],
    answers: { type: Map, of: String, default: {} },
    flagged: { type: [String], default: [] },
    score: { type: Number, default: null },
    totalMarks: { type: Number, default: null },
    correctCount: { type: Number, default: null },
    incorrectCount: { type: Number, default: null },
  },
  { timestamps: true },
);

// One attempt per student per exam.
attemptSchema.index({ examId: 1, studentId: 1 }, { unique: true });

export type AttemptDocument = HydratedDocument<InferSchemaType<typeof attemptSchema>>;
export const ExamAttempt = model("ExamAttempt", attemptSchema);
