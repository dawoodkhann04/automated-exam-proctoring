import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { EVENT_TYPES } from "../utils/monitoringRules.js";

/**
 * Something suspicious noticed during an attempt (docs: MonitoringEvents).
 *
 * - source "browser": really detected by the student's exam page
 *   (tab switch, leaving full screen, camera blocked) — Iteration 1.
 * - source "cv_service": sent by the separate computer-vision service in
 *   Iteration 2. Until then, only demo rows exist, marked isDemo: true.
 *
 * Events are never edited after they're recorded (NFR-25); the examiner's
 * decision is stored separately in the Reviews collection.
 */
const monitoringEventSchema = new Schema({
  examId: { type: Types.ObjectId, ref: "Exam", required: true, index: true },
  attemptId: { type: Types.ObjectId, ref: "ExamAttempt", required: true, index: true },
  studentId: { type: Types.ObjectId, ref: "User", required: true },
  eventType: { type: String, enum: EVENT_TYPES, required: true },
  source: { type: String, enum: ["browser", "cv_service"], required: true },
  timestamp: { type: Date, default: Date.now },
  severity: { type: String, enum: ["low", "medium", "high"], required: true },
  details: { type: String, default: "", maxlength: 300 },
  evidencePath: { type: String, default: null },
  isDemo: { type: Boolean, default: false },
});

export type MonitoringEventDocument = HydratedDocument<InferSchemaType<typeof monitoringEventSchema>>;
export const MonitoringEvent = model("MonitoringEvent", monitoringEventSchema);
