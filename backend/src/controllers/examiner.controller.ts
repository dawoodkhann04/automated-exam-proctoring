import type { Request, Response } from "express";
import * as service from "../services/examiner.service.js";
import * as monitoring from "../services/monitoring.service.js";

/**
 * Thin controllers for the examiner portal: read the request, call the
 * service, reply { success: true, data }. requireAuth + requireRole("examiner")
 * run before all of these, so req.user is always a logged-in examiner.
 */

const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ success: true, data });
const p = (req: Request, name: string) => String(req.params[name]);

export const listExams = async (req: Request, res: Response) => ok(res, await service.listExams(req.user!));
export const getExam = async (req: Request, res: Response) => ok(res, await service.getExam(req.user!, p(req, "examId")));
export const createExam = async (req: Request, res: Response) =>
  ok(res, await service.createExam(req.user!, req.body), 201);
export const updateExam = async (req: Request, res: Response) =>
  ok(res, await service.updateExam(req.user!, p(req, "examId"), req.body));
export const deleteExam = async (req: Request, res: Response) => {
  await service.deleteExam(req.user!, p(req, "examId"));
  ok(res, null);
};
export const setSchedule = async (req: Request, res: Response) =>
  ok(res, await service.setSchedule(req.user!, p(req, "examId"), req.body));
export const publishExam = async (req: Request, res: Response) =>
  ok(res, await service.publishExam(req.user!, p(req, "examId")));
export const unpublishExam = async (req: Request, res: Response) =>
  ok(res, await service.unpublishExam(req.user!, p(req, "examId")));
export const setResultsReleased = async (req: Request, res: Response) =>
  ok(res, await service.setResultsReleased(req.user!, p(req, "examId"), req.body.released));

export const addQuestion = async (req: Request, res: Response) =>
  ok(res, await service.addQuestion(req.user!, p(req, "examId"), req.body), 201);
export const updateQuestion = async (req: Request, res: Response) =>
  ok(res, await service.updateQuestion(req.user!, p(req, "examId"), p(req, "questionId"), req.body));
export const deleteQuestion = async (req: Request, res: Response) =>
  ok(res, await service.deleteQuestion(req.user!, p(req, "examId"), p(req, "questionId")));
export const moveQuestion = async (req: Request, res: Response) =>
  ok(res, await service.moveQuestion(req.user!, p(req, "examId"), p(req, "questionId"), req.body.direction));

export const listJoinRequests = async (req: Request, res: Response) =>
  ok(res, await service.listJoinRequests(req.user!));
export const decideJoinRequest = async (req: Request, res: Response) => {
  await service.decideJoinRequest(req.user!, p(req, "requestId"), req.body.decision);
  ok(res, null);
};

export const listAttempts = async (req: Request, res: Response) => ok(res, await service.listAttempts(req.user!));

export const listEvents = async (req: Request, res: Response) => ok(res, await monitoring.listEvents(req.user!));
export const getEvent = async (req: Request, res: Response) =>
  ok(res, await monitoring.getEvent(req.user!, p(req, "eventId")));
export const reviewEvent = async (req: Request, res: Response) =>
  ok(res, await monitoring.reviewEvent(req.user!, p(req, "eventId"), req.body));
