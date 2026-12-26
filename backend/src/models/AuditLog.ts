import { Schema, Types, model } from "mongoose";

/**
 * Who did what, and when (architecture: "Audit Logger"; NFR-23 record
 * reviewer actions, NFR-25 no silent changes). Entries are only ever added,
 * never changed or deleted by the app.
 */
const auditLogSchema = new Schema({
  actorId: { type: Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true }, // e.g. "event.reviewed", "join_request.approved"
  targetType: { type: String, required: true }, // e.g. "MonitoringEvent"
  targetId: { type: Types.ObjectId, required: true },
  details: { type: Schema.Types.Mixed, default: {} },
  at: { type: Date, default: Date.now, index: true },
});

export const AuditLog = model("AuditLog", auditLogSchema);
