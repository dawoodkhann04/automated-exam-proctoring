import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";

/**
 * One multiple-choice question of an exam (docs: Questions collection).
 * correctIndex is the position of the right option (0 = first).
 * It is NEVER sent to students (see services/views.ts).
 */
const questionSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: "Exam", required: true, index: true },
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [String],
      validate: [(v: string[]) => v.length >= 2 && v.length <= 6, "A question needs 2 to 6 options."],
    },
    correctIndex: { type: Number, required: true, min: 0 },
    marks: { type: Number, required: true, min: 1, max: 20 },
    /** Position in the exam (0, 1, 2 …). */
    order: { type: Number, required: true },
  },
  { timestamps: true },
);

export type QuestionDocument = HydratedDocument<InferSchemaType<typeof questionSchema>>;
export const Question = model("Question", questionSchema);
