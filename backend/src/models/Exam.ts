import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";

/**
 * An examination (docs: Exams collection, plus the fields the diagrams need).
 *
 * - code: the unique "Exam ID" students type to request access. Generated the
 *   first time the exam is published (use case: Publish examination → Generate exam ID).
 * - status is NOT stored: it's worked out from published + the clock
 *   (see utils/examRules.ts), so it can never be out of date.
 * - Questions live in their own collection (Question.ts), as in the docs.
 */
const examSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    courseCode: { type: String, required: true, trim: true, uppercase: true },
    courseName: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    durationMinutes: { type: Number, required: true, min: 5, max: 300 },
    passPercent: { type: Number, required: true, min: 1, max: 100 },
    instructions: { type: [String], default: [] },
    proctoring: {
      webcamRequired: { type: Boolean, default: true },
      fullScreenRequired: { type: Boolean, default: true },
      tabSwitchMonitoring: { type: Boolean, default: true },
    },
    releaseResultsImmediately: { type: Boolean, default: false },
    resultsReleased: { type: Boolean, default: false },
    startTime: { type: Date, default: null },
    endTime: { type: Date, default: null },
    published: { type: Boolean, default: false },
    code: { type: String, default: null },
    createdBy: { type: Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true },
);

// Unique only among exams that have a code (drafts have none yet).
examSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });

export type ExamFields = InferSchemaType<typeof examSchema>;
export type ExamDocument = HydratedDocument<ExamFields>;
export const Exam = model("Exam", examSchema);
