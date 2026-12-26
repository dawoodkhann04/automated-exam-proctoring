import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from "mongoose";

export const JOIN_REQUEST_STATUSES = ["awaiting_approval", "approved", "rejected"] as const;
export type JoinRequestStatus = (typeof JOIN_REQUEST_STATUSES)[number];

/**
 * A student's request to join an exam after entering its Exam ID.
 * The examiner accepts or rejects it (use case: Accept or reject requests;
 * flowchart: "Authorized to access examination?"). Not in database-design.md
 * yet, but required by the diagrams ("exam enrollment" data access).
 */
const joinRequestSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: "Exam", required: true, index: true },
    studentId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: JOIN_REQUEST_STATUSES, default: "awaiting_approval" },
    requestedAt: { type: Date, default: Date.now },
    decidedAt: { type: Date, default: null },
    decidedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

// A student can request each exam only once.
joinRequestSchema.index({ examId: 1, studentId: 1 }, { unique: true });

export type JoinRequestDocument = HydratedDocument<InferSchemaType<typeof joinRequestSchema>>;
export const JoinRequest = model("JoinRequest", joinRequestSchema);
