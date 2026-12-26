import type { Types } from "mongoose";
import { AuditLog } from "../models/AuditLog.js";

/**
 * The Audit Logger from the architecture diagram. Writing a log entry must
 * never break the action itself, so failures are only printed.
 */
export async function audit(
  actorId: Types.ObjectId,
  action: string,
  target: { type: string; id: Types.ObjectId },
  details: Record<string, unknown> = {},
) {
  try {
    await AuditLog.create({ actorId, action, targetType: target.type, targetId: target.id, details });
  } catch (error) {
    console.error("Audit log failed:", error);
  }
}
