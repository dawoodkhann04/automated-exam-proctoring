import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../models/User.js";

/**
 * A JWT ("JSON Web Token") is a signed pass the server gives after login.
 * The frontend sends it back on every request in the header
 *   Authorization: Bearer <token>
 * Only the server knows JWT_SECRET, so nobody can forge or edit a token.
 */
export interface TokenPayload {
  sub: string; // the user's id
  role: UserRole;
  tv: number; // tokenVersion at the time of login
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    algorithm: "HS256",
  });
}

/** Returns the payload, or null if the token is fake, edited or expired. */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return null;
    return { sub: decoded.sub, role: decoded.role, tv: decoded.tv };
  } catch {
    return null;
  }
}
