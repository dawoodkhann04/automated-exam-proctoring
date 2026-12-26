import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";

/**
 * An examiner's decision on one monitoring event (docs: Reviews collection;
 * FR-19 review flagged events, FR-20 give feedback).
 * "confirmed" only means the examiner agrees it is suspicious — the system
 * never makes disciplinary decisions by itself.
 */
const reviewSchema = new Schema({
  eventId: { type: Types.ObjectId, ref: "MonitoringEvent", required: true, unique: true },
  reviewerId: { type: Types.ObjectId, ref: "User", required: true },
  reviewStatus: { type: String, enum: ["confirmed", "dismissed"], required: true },
  feedback: { type: String, required: true, maxlength: 500 },
  reviewedAt: { type: Date, default: Date.now },
});

export type ReviewDocument = HydratedDocument<InferSchemaType<typeof reviewSchema>>;
export const Review = model("Review", reviewSchema);
