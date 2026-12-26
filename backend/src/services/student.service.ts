import { Types } from "mongoose";
import { Exam, type ExamDocument } from "../models/Exam.js";
import { ExamAttempt, type AttemptDocument } from "../models/ExamAttempt.js";
import { JoinRequest } from "../models/JoinRequest.js";
import { Question, type QuestionDocument } from "../models/Question.js";
import { User, type UserDocument } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { examStatus } from "../utils/examRules.js";
import { finalizeAttempt, finalizeExpiredAttempts, isExpired } from "./attemptLifecycle.js";
import { attemptView, examSessionView, studentExamView, type StudentAttemptState } from "./views.js";

/**
 * Business logic for the student portal, following the flowchart:
 * Student Dashboard → enter Exam ID → Request to Join → (examiner decides)
 * → Grant access → Start examination, timer, questions → Submit.
 * A student only ever sees their own requests and attempts.
 */

/* ------------------------------ helpers ------------------------------ */

const attemptState = (attempt?: AttemptDocument | null): StudentAttemptState =>
  !attempt ? "none" : attempt.status === "in_progress" ? "in_progress" : "submitted";

/** Results are visible when the exam shows them straight away or the examiner released them. */
const resultsVisible = (exam: ExamDocument) => exam.releaseResultsImmediately || exam.resultsReleased;

async function examinerNames(exams: ExamDocument[]) {
  const examiners = await User.find({ _id: { $in: exams.map((e) => e.createdBy) } }, { name: 1 });
  return (exam: ExamDocument) => examiners.find((u) => u._id.equals(exam.createdBy))?.name ?? "Examiner";
}

/** Questions of an attempt, in the order the student saw them. */
async function attemptQuestions(attempt: AttemptDocument): Promise<QuestionDocument[]> {
  const questions = await Question.find({ _id: { $in: attempt.questionIds } });
  return attempt.questionIds.flatMap((id) => questions.filter((q) => q._id.equals(id)));
}

async function requireMyAttempt(student: UserDocument, attemptId: string) {
  const attempt = Types.ObjectId.isValid(attemptId)
    ? await ExamAttempt.findOne({ _id: attemptId, studentId: student._id })
    : null;
  if (!attempt) throw new AppError(404, "This attempt could not be found.");
  return attempt;
}

/* ----------------------------- examinations -------------------------- */

/**
 * Every published exam this student has asked to join, with their access
 * status and whether they've started or finished it. The frontend sorts
 * them into Available / Upcoming / Waiting for approval.
 */
export async function listMyExams(student: UserDocument) {
  await finalizeExpiredAttempts({ studentId: student._id });
  const requests = await JoinRequest.find({ studentId: student._id });
  const exams = await Exam.find({ _id: { $in: requests.map((r) => r.examId) }, published: true });
  const ids = exams.map((e) => e._id);
  const [questions, attempts, nameOf] = await Promise.all([
    Question.find({ examId: { $in: ids } }),
    ExamAttempt.find({ studentId: student._id, examId: { $in: ids } }),
    examinerNames(exams),
  ]);

  return exams.map((exam) => {
    const request = requests.find((r) => r.examId.equals(exam._id))!;
    const attempt = attempts.find((a) => a.examId.equals(exam._id));
    const examQuestions = questions.filter((q) => q.examId.equals(exam._id));
    return studentExamView(exam, examQuestions, nameOf(exam), request.status, attemptState(attempt));
  });
}

export async function getMyExam(student: UserDocument, examId: string) {
  const exams = await listMyExams(student);
  return exams.find((e) => e.id === examId) ?? null;
}

/** Enter Exam ID → Request to join (flowchart: "Checking ID" → valid → "Request to Join"). */
export async function requestToJoin(student: UserDocument, code: string) {
  const exam = await Exam.findOne({ code, published: true });
  if (!exam || examStatus(exam) === "completed") {
    throw new AppError(404, "No open examination was found with this Exam ID. Check the ID with your examiner.");
  }
  try {
    await JoinRequest.create({ examId: exam._id, studentId: student._id });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new AppError(409, "You have already requested access to this examination.");
    }
    throw error;
  }
  const [questions, nameOf] = await Promise.all([Question.find({ examId: exam._id }), examinerNames([exam])]);
  return studentExamView(exam, questions, nameOf(exam), "awaiting_approval", "none");
}

/* ------------------------------- attempts ---------------------------- */

/**
 * Start the exam, or RESUME it after a refresh. The end time is fixed by the
 * server when the attempt starts, so reloading can never add time.
 */
export async function startAttempt(student: UserDocument, examId: string) {
  if (!Types.ObjectId.isValid(examId)) throw new AppError(404, "Examination not found.");
  const [exam, request] = await Promise.all([
    Exam.findOne({ _id: examId, published: true }),
    JoinRequest.findOne({ examId, studentId: student._id }),
  ]);
  if (!exam || request?.status !== "approved") {
    throw new AppError(403, "You are not allowed to take this examination.");
  }

  const existing = await ExamAttempt.findOne({ examId: exam._id, studentId: student._id });
  if (existing) {
    if (isExpired(existing)) await finalizeAttempt(existing, true);
    if (existing.status !== "in_progress") throw new AppError(409, "You have already submitted this examination.");
    return examSessionView(existing, exam, await attemptQuestions(existing), student);
  }

  if (examStatus(exam) !== "live") throw new AppError(409, "This examination is not open right now.");
  const questions = await Question.find({ examId: exam._id }).sort({ order: 1 });
  if (questions.length === 0) throw new AppError(409, "This examination has no questions.");

  const now = Date.now();
  // Time runs out at the exam duration, or when the exam window closes, whichever is first.
  const endsAt = new Date(Math.min(now + exam.durationMinutes * 60_000, exam.endTime!.getTime()));
  try {
    const attempt = await ExamAttempt.create({
      examId: exam._id,
      studentId: student._id,
      startedAt: new Date(now),
      endsAt,
      questionIds: questions.map((q) => q._id),
    });
    return examSessionView(attempt, exam, questions, student);
  } catch (error) {
    // Two "Start" clicks at the same moment: the second one simply resumes.
    if ((error as { code?: number }).code === 11000) return startAttempt(student, examId);
    throw error;
  }
}

/** Save (or clear, with optionId = null) the answer to one question. Auto-save calls this. */
export async function saveAnswer(student: UserDocument, attemptId: string, questionId: string, optionId: string | null) {
  const attempt = await requireMyAttempt(student, attemptId);
  if (attempt.status !== "in_progress") throw new AppError(409, "This attempt has already been submitted.");
  if (isExpired(attempt)) {
    await finalizeAttempt(attempt, true);
    throw new AppError(409, "Time is up for this attempt. It has been submitted automatically.");
  }
  if (!attempt.questionIds.some((id) => id.toString() === questionId)) {
    throw new AppError(400, "This question is not part of your examination.");
  }
  if (optionId === null) {
    attempt.answers.delete(questionId);
  } else {
    const question = await Question.findById(questionId, { options: 1 });
    const index = Number(optionId.match(new RegExp(`^${questionId}-o(\\d+)$`))?.[1]) - 1;
    if (!question || !(index >= 0 && index < question.options.length)) {
      throw new AppError(400, "That answer choice is not valid.");
    }
    attempt.answers.set(questionId, optionId);
  }
  await attempt.save();
}

/** Mark / unmark a question "for review" (only for the student's own navigation). */
export async function setFlag(student: UserDocument, attemptId: string, questionId: string, flagged: boolean) {
  const attempt = await requireMyAttempt(student, attemptId);
  if (attempt.status !== "in_progress") return;
  const set = new Set(attempt.flagged);
  if (flagged) set.add(questionId);
  else set.delete(questionId);
  attempt.flagged = [...set];
  await attempt.save();
}

/** Submit the attempt and mark it. A second submit just returns the stored result. */
export async function submitAttempt(student: UserDocument, attemptId: string, auto: boolean) {
  const attempt = await requireMyAttempt(student, attemptId);
  // Time ran out on the server's clock → it's an automatic submission, whatever the browser says.
  await finalizeAttempt(attempt, auto || Date.now() > attempt.endsAt.getTime());
  const exam = (await Exam.findById(attempt.examId))!;
  return attemptView(attempt, exam, await attemptQuestions(attempt), student, resultsVisible(exam));
}

/** The student's finished attempts, newest first (marks hidden until released). */
export async function listMyAttempts(student: UserDocument) {
  await finalizeExpiredAttempts({ studentId: student._id });
  const attempts = await ExamAttempt.find({ studentId: student._id, status: { $ne: "in_progress" } }).sort({
    startedAt: -1,
  });
  const [exams, questions] = await Promise.all([
    Exam.find({ _id: { $in: attempts.map((a) => a.examId) } }),
    Question.find({ _id: { $in: attempts.flatMap((a) => a.questionIds) } }),
  ]);
  return attempts.flatMap((attempt) => {
    const exam = exams.find((e) => e._id.equals(attempt.examId));
    if (!exam) return [];
    const ordered = attempt.questionIds.flatMap((id) => questions.filter((q) => q._id.equals(id)));
    return [attemptView(attempt, exam, ordered, student, resultsVisible(exam))];
  });
}

export async function getMyAttempt(student: UserDocument, attemptId: string) {
  const attempts = await listMyAttempts(student);
  return attempts.find((a) => a.id === attemptId) ?? null;
}
