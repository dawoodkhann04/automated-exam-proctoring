import type { Request, Response } from "express";
import { toPublicUser } from "../models/User.js";
import * as authService from "../services/auth.service.js";

/**
 * Controllers are thin: read the request, call the service, send the reply.
 * Every successful reply looks like { success: true, data: ... }.
 * (Express 5 passes thrown errors to the error handler automatically.)
 */

export async function register(req: Request, res: Response) {
  const result = await authService.register(req.body);
  res.status(201).json({ success: true, data: result });
}

export async function login(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.json({ success: true, data: result });
}

export function me(req: Request, res: Response) {
  res.json({ success: true, data: { user: toPublicUser(req.user!) } });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await authService.updateProfile(req.user!, req.body);
  res.json({ success: true, data: { user } });
}

export async function changePassword(req: Request, res: Response) {
  const token = await authService.changePassword(req.user!.id, req.body);
  res.json({ success: true, message: "Password changed.", data: { token } });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.user!.id);
  res.json({ success: true, message: "Logged out." });
}
