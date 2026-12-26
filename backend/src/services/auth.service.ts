import bcrypt from "bcryptjs";
import { User, toPublicUser, type PublicUser, type UserDocument } from "../models/User.js";
import type { ChangePasswordInput, LoginInput, RegisterInput, UpdateProfileInput } from "../schemas/auth.schema.js";
import { AppError } from "../utils/AppError.js";
import { signToken } from "../utils/token.js";

/** How much work bcrypt does per hash. 12 is a common safe default. */
const SALT_ROUNDS = 12;

/**
 * Used when the email does not exist, so a failed login takes the same time
 * either way. Otherwise an attacker could time responses to discover
 * which emails have accounts.
 */
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function issueToken(user: UserDocument): string {
  return signToken({ sub: user.id, role: user.role as PublicUser["role"], tv: user.tokenVersion ?? 0 });
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  if (await User.exists({ email: input.email })) {
    throw new AppError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  try {
    const user = await User.create({ name: input.name, email: input.email, role: input.role, passwordHash });
    return { user: toPublicUser(user), token: issueToken(user) };
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the unique index catches it.
    if ((error as { code?: number }).code === 11000) {
      throw new AppError(409, "An account with this email already exists.");
    }
    throw error;
  }
}

export async function login({ email, password }: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email }).select("+passwordHash +tokenVersion");
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // Deliberately vague: never reveal whether the email or the password was wrong.
  if (!user || !passwordOk) throw new AppError(401, "Invalid email or password.");

  return { user: toPublicUser(user), token: issueToken(user) };
}

export async function updateProfile(user: UserDocument, changes: UpdateProfileInput): Promise<PublicUser> {
  user.name = changes.name;
  if (changes.phone !== undefined) user.phone = changes.phone || undefined; // "" removes it
  await user.save();
  return toPublicUser(user);
}

/**
 * Changes the password and returns a fresh token.
 * tokenVersion goes up, so every other device that was logged in is signed out.
 */
export async function changePassword(userId: string, input: ChangePasswordInput): Promise<string> {
  const user = await User.findById(userId).select("+passwordHash +tokenVersion");
  if (!user) throw new AppError(401, "Please log in to continue.");

  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    throw new AppError(400, "Your current password is incorrect.", {
      currentPassword: "Your current password is incorrect.",
    });
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  return issueToken(user);
}

/** Secure logout (FR-03): makes every token issued so far invalid. */
export async function logout(userId: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}
