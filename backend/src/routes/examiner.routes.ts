import { Router } from "express";
import * as c from "../controllers/examiner.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  decideRequestSchema,
  examDetailsSchema,
  moveQuestionSchema,
  questionSchema,
  releaseResultsSchema,
  reviewEventSchema,
  scheduleSchema,
} from "../schemas/exam.schema.js";

/** /api/examiner/... — examiners only (FR-02). */
const router = Router();
router.use(requireAuth, requireRole("examiner"));

// Examinations (create, edit, schedule, publish)
router.get("/exams", c.listExams);
router.post("/exams", validate(examDetailsSchema), c.createExam);
router.get("/exams/:examId", c.getExam);
router.put("/exams/:examId", validate(examDetailsSchema), c.updateExam);
router.delete("/exams/:examId", c.deleteExam);
router.put("/exams/:examId/schedule", validate(scheduleSchema), c.setSchedule);
router.post("/exams/:examId/publish", c.publishExam);
router.post("/exams/:examId/unpublish", c.unpublishExam);
router.put("/exams/:examId/results-release", validate(releaseResultsSchema), c.setResultsReleased);

// Questions
router.post("/exams/:examId/questions", validate(questionSchema), c.addQuestion);
router.put("/exams/:examId/questions/:questionId", validate(questionSchema), c.updateQuestion);
router.delete("/exams/:examId/questions/:questionId", c.deleteQuestion);
router.post("/exams/:examId/questions/:questionId/move", validate(moveQuestionSchema), c.moveQuestion);

// Join requests (accept / reject)
router.get("/join-requests", c.listJoinRequests);
router.patch("/join-requests/:requestId", validate(decideRequestSchema), c.decideJoinRequest);

// Attempts and results
router.get("/attempts", c.listAttempts);

// Monitoring events and reviews (FR-17 to FR-20)
router.get("/events", c.listEvents);
router.get("/events/:eventId", c.getEvent);
router.put("/events/:eventId/review", validate(reviewEventSchema), c.reviewEvent);

export default router;
