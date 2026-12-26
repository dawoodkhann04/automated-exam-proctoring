import type { RequestHandler } from "express";
import { User, type UserRole } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/token.js";

/**
 * Protects a route: only requests with a valid login token get through.
 * It also re-loads the user from the database, so a deleted account or a
 * logged-out token (old tokenVersion) is rejected straight away.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) return next(new AppError(401, "Please log in to continue."));

  const payload = verifyToken(token);
  if (!payload) return next(new AppError(401, "Your session has expired. Please log in again."));

  const user = await User.findById(payload.sub).select("+tokenVersion");
  if (!user || user.tokenVersion !== payload.tv) {
    return next(new AppError(401, "Your session has expired. Please log in again."));
  }

  req.user = user;
  next();
};

/**
 * Allows only certain roles, e.g. requireRole("examiner").
 * Must come after requireAuth. This is the REAL access check (FR-02);
 * the frontend's route guards only hide pages for a nicer experience.
 */
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role as UserRole)) {
      return next(new AppError(403, "You do not have permission to do this."));
    }
    next();
  };
