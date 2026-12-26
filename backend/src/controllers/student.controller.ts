import type { Request, Response } from "express";
import * as monitoring from "../services/monitoring.service.js";
import * as service from "../services/student.service.js";
import { AppError } from "../utils/AppError.js";

/** Thin controllers for the student portal (req.user is always a logged-in student). */

const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ success: true, data });
const p = (req: Request, name: string) => String(req.params[name]);

export const listExams = async (req: Request, res: Response) => ok(res, await service.listMyExams(req.user!));
export const getExam = async (req: Request, res: Response) => {
  const exam = await service.getMyExam(req.user!, p(req, "examId"));
  if (!exam) throw new AppError(404, "This exam doesn't exist or you haven't requested access to it.");
  ok(res, exam);
};
export const requestToJoin = async (req: Request, res: Response) =>
  ok(res, await service.requestToJoin(req.user!, req.body.code), 201);

export const startAttempt = async (req: Request, res: Response) =>
  ok(res, await service.startAttempt(req.user!, p(req, "examId")));
export const saveAnswer = async (req: Request, res: Response) => {
  await service.saveAnswer(req.user!, p(req, "attemptId"), p(req, "questionId"), req.body.optionId);
  ok(res, null);
};
export const setFlag = async (req: Request, res: Response) => {
  await service.setFlag(req.user!, p(req, "attemptId"), p(req, "questionId"), req.body.flagged);
  ok(res, null);
};
export const submitAttempt = async (req: Request, res: Response) =>
  ok(res, await service.submitAttempt(req.user!, p(req, "attemptId"), req.body.auto));

export const recordEvent = async (req: Request, res: Response) => {
  await monitoring.recordBrowserEvent(req.user!, p(req, "attemptId"), req.body.eventType, req.body.details);
  ok(res, null, 201);
};

export const listAttempts = async (req: Request, res: Response) => ok(res, await service.listMyAttempts(req.user!));
export const getAttempt = async (req: Request, res: Response) => {
  const attempt = await service.getMyAttempt(req.user!, p(req, "attemptId"));
  if (!attempt) throw new AppError(404, "Result not found.");
  ok(res, attempt);
};
