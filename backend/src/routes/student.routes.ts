import { Router } from "express";
import * as c from "../controllers/student.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { browserEventSchema, joinExamSchema, saveAnswerSchema, setFlagSchema, submitAttemptSchema } from "../schemas/exam.schema.js";

/** /api/student/... — students only (FR-02). */
const router = Router();
router.use(requireAuth, requireRole("student"));

// Exams and joining with an Exam ID
router.get("/exams", c.listExams);
router.get("/exams/:examId", c.getExam);
router.post("/join-requests", validate(joinExamSchema), c.requestToJoin);

// Taking an exam
router.post("/exams/:examId/attempt", c.startAttempt);
router.put("/attempts/:attemptId/answers/:questionId", validate(saveAnswerSchema), c.saveAnswer);
router.put("/attempts/:attemptId/flags/:questionId", validate(setFlagSchema), c.setFlag);
router.post("/attempts/:attemptId/submit", validate(submitAttemptSchema), c.submitAttempt);
router.post("/attempts/:attemptId/events", validate(browserEventSchema), c.recordEvent);

// Results and history
router.get("/attempts", c.listAttempts);
router.get("/attempts/:attemptId", c.getAttempt);

export default router;
