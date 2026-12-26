import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

/** The two roles in the system (there is no admin role). */
export const USER_ROLES = ["student", "examiner"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * A person who can log in: a student or an examiner (docs: Users collection).
 *
 * - passwordHash: we never store the real password, only a bcrypt hash.
 *   `select: false` means queries leave it out unless we ask for it.
 * - tokenVersion: written inside every login token. Logging out or changing
 *   the password increases it, so all older tokens stop working.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true },
    phone: { type: String, trim: true },
    /** University registration number (students), e.g. "FA22-BCS-045". */
    registrationNo: { type: String, trim: true },
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserFields>;

export const User = model("User", userSchema);

/** The safe version of a user that the API sends to the frontend. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  registrationNo?: string;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    ...(user.phone && { phone: user.phone }),
    ...(user.registrationNo && { registrationNo: user.registrationNo }),
  };
}
