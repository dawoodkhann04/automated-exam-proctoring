import { Types } from "mongoose";
import { Exam, type ExamDocument } from "../models/Exam.js";
import { ExamAttempt } from "../models/ExamAttempt.js";
import { JoinRequest } from "../models/JoinRequest.js";
import { Question, type QuestionDocument } from "../models/Question.js";
import { User, type UserDocument } from "../models/User.js";
import type { ExamDetailsInput, QuestionInput, ScheduleInput } from "../schemas/exam.schema.js";
import { AppError } from "../utils/AppError.js";
import { examStatus, generateExamCode, isExamEditable } from "../utils/examRules.js";
import { audit } from "./audit.service.js";
import { finalizeExpiredAttempts } from "./attemptLifecycle.js";
import { attemptView, examinerExamView, type ExamCounts } from "./views.js";

/**
 * Business logic for the examiner portal (architecture: "Examination manager",
 * "Exam access manager" and part of "Exam session manager").
 * Every function receives the logged-in examiner and only ever touches
 * THEIR OWN exams.
 */

/* ------------------------------ helpers ------------------------------ */

async function requireMyExam(examiner: UserDocument, examId: string): Promise<ExamDocument> {
  if (!Types.ObjectId.isValid(examId)) throw new AppError(404, "Examination not found.");
  const exam = await Exam.findOne({ _id: examId, createdBy: examiner._id });
  if (!exam) throw new AppError(404, "Examination not found.");
  return exam;
}

function requireEditable(exam: ExamDocument) {
  if (!isExamEditable(exam)) {
    throw new AppError(409, "This examination has already started, so it can no longer be changed.");
  }
}

function questionsOf(examId: Types.ObjectId | string) {
  return Question.find({ examId }).sort({ order: 1 });
}

/** Builds the full examiner view for several exams with few database queries. */
async function buildViews(examiner: UserDocument, exams: ExamDocument[]) {
  const ids = exams.map((e) => e._id);
  const [questions, requestCounts, attemptCounts] = await Promise.all([
    Question.find({ examId: { $in: ids } }).sort({ order: 1 }),
    JoinRequest.aggregate<{ _id: { examId: Types.ObjectId; status: string }; n: number }>([
      { $match: { examId: { $in: ids } } },
      { $group: { _id: { examId: "$examId", status: "$status" }, n: { $sum: 1 } } },
    ]),
    ExamAttempt.aggregate<{ _id: Types.ObjectId; n: number }>([
      { $match: { examId: { $in: ids } } },
      { $group: { _id: "$examId", n: { $sum: 1 } } },
    ]),
  ]);

  return exams.map((exam) => {
    const key = exam._id.toString();
    const count = (status: string) =>
      requestCounts.find((r) => r._id.examId.toString() === key && r._id.status === status)?.n ?? 0;
    const counts: ExamCounts = {
      pendingRequestCount: count("awaiting_approval"),
      approvedStudentCount: count("approved"),
      attemptCount: attemptCounts.find((a) => a._id.toString() === key)?.n ?? 0,
    };
    const examQuestions = questions.filter((q) => q.examId.toString() === key);
    return examinerExamView(exam, examQuestions, examiner, counts);
  });
}

async function viewOne(examiner: UserDocument, exam: ExamDocument) {
  const [view] = await buildViews(examiner, [exam]);
  return view;
}

function detailsFromInput(input: ExamDetailsInput) {
  return {
    title: input.title,
    courseCode: input.courseCode.toUpperCase(),
    courseName: input.courseName,
    description: input.description,
    durationMinutes: input.durationMinutes,
    passPercent: input.passPercent,
    instructions: input.instructions
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    proctoring: {
      webcamRequired: input.webcamRequired,
      fullScreenRequired: input.fullScreenRequired,
      tabSwitchMonitoring: input.tabSwitchMonitoring,
    },
    releaseResultsImmediately: input.releaseResultsImmediately,
  };
}

/* ---------------------------- examinations --------------------------- */

export async function listExams(examiner: UserDocument) {
  const exams = await Exam.find({ createdBy: examiner._id }).sort({ updatedAt: -1 });
  return buildViews(examiner, exams);
}

export async function getExam(examiner: UserDocument, examId: string) {
  return viewOne(examiner, await requireMyExam(examiner, examId));
}

/** New exams start as drafts: no questions, no schedule, no Exam ID yet. */
export async function createExam(examiner: UserDocument, input: ExamDetailsInput) {
  const exam = await Exam.create({ ...detailsFromInput(input), createdBy: examiner._id });
  return viewOne(examiner, exam);
}

export async function updateExam(examiner: UserDocument, examId: string, input: ExamDetailsInput) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  exam.set(detailsFromInput(input));
  await exam.save();
  return viewOne(examiner, exam);
}

/** Only exams nobody has attempted can be deleted (keeps results and audit records safe). */
export async function deleteExam(examiner: UserDocument, examId: string) {
  const exam = await requireMyExam(examiner, examId);
  if (await ExamAttempt.exists({ examId: exam._id })) {
    throw new AppError(409, "Students have already attempted this examination, so it can't be deleted.");
  }
  await Promise.all([Question.deleteMany({ examId: exam._id }), JoinRequest.deleteMany({ examId: exam._id })]);
  await exam.deleteOne();
}

export async function setSchedule(examiner: UserDocument, examId: string, input: ScheduleInput) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  const start = new Date(input.startTime);
  const end = new Date(input.endTime);
  if (end.getTime() - start.getTime() < exam.durationMinutes * 60_000) {
    throw new AppError(400, `The window must be at least as long as the exam (${exam.durationMinutes} min).`, {
      endTime: `The window must be at least as long as the exam (${exam.durationMinutes} min).`,
    });
  }
  exam.startTime = start;
  exam.endTime = end;
  await exam.save();
  return viewOne(examiner, exam);
}

/** What is still missing before publishing. Empty list = ready. */
function publishProblems(exam: ExamDocument, questionCount: number) {
  const problems: string[] = [];
  if (questionCount === 0) problems.push("Add at least one question.");
  if (!exam.startTime || !exam.endTime) problems.push("Set the exam schedule.");
  else if (exam.startTime.getTime() <= Date.now()) problems.push("The opening time must be in the future.");
  return problems;
}

/** Publish: the unique Exam ID is generated the first time (use case: Generate exam ID). */
export async function publishExam(examiner: UserDocument, examId: string) {
  const exam = await requireMyExam(examiner, examId);
  const problems = publishProblems(exam, await Question.countDocuments({ examId: exam._id }));
  if (problems.length > 0) throw new AppError(400, problems.join(" "));

  exam.published = true;
  if (exam.code) {
    await exam.save();
  } else {
    // Retry in the very unlikely case the random code already exists.
    for (let tries = 0; ; tries++) {
      exam.code = generateExamCode(exam.courseCode);
      try {
        await exam.save();
        break;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000 || tries >= 5) throw error;
      }
    }
  }
  await audit(examiner._id, "exam.published", { type: "Exam", id: exam._id }, { code: exam.code });
  return viewOne(examiner, exam);
}

/** Back to draft, only before the exam opens. */
export async function unpublishExam(examiner: UserDocument, examId: string) {
  const exam = await requireMyExam(examiner, examId);
  if (examStatus(exam) !== "scheduled") {
    throw new AppError(409, "Only a scheduled exam that hasn't started can be unpublished.");
  }
  exam.published = false;
  await exam.save();
  await audit(examiner._id, "exam.unpublished", { type: "Exam", id: exam._id });
  return viewOne(examiner, exam);
}

export async function setResultsReleased(examiner: UserDocument, examId: string, released: boolean) {
  const exam = await requireMyExam(examiner, examId);
  exam.resultsReleased = released;
  await exam.save();
  await audit(examiner._id, released ? "results.released" : "results.hidden", { type: "Exam", id: exam._id });
  return viewOne(examiner, exam);
}

/* ------------------------------ questions ---------------------------- */

const questionFields = (input: QuestionInput) => ({
  questionText: input.text,
  options: input.options.map((o) => o.text),
  correctIndex: input.correctIndex,
  marks: input.marks,
});

/** Saving a question also counts as a change to the exam (updates its "last changed" time). */
async function touch(exam: ExamDocument) {
  exam.markModified("title");
  await exam.save();
}

async function requireQuestion(exam: ExamDocument, questionId: string): Promise<QuestionDocument> {
  const question = Types.ObjectId.isValid(questionId)
    ? await Question.findOne({ _id: questionId, examId: exam._id })
    : null;
  if (!question) throw new AppError(404, "Question not found.");
  return question;
}

export async function addQuestion(examiner: UserDocument, examId: string, input: QuestionInput) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  const last = await Question.findOne({ examId: exam._id }).sort({ order: -1 });
  await Question.create({ ...questionFields(input), examId: exam._id, order: (last?.order ?? -1) + 1 });
  await touch(exam);
  return viewOne(examiner, exam);
}

export async function updateQuestion(examiner: UserDocument, examId: string, questionId: string, input: QuestionInput) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  const question = await requireQuestion(exam, questionId);
  question.set(questionFields(input));
  await question.save();
  await touch(exam);
  return viewOne(examiner, exam);
}

export async function deleteQuestion(examiner: UserDocument, examId: string, questionId: string) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  const question = await requireQuestion(exam, questionId);
  await question.deleteOne();
  await touch(exam);
  return viewOne(examiner, exam);
}

/** Move a question one place up (-1) or down (+1) by swapping with its neighbour. */
export async function moveQuestion(examiner: UserDocument, examId: string, questionId: string, direction: -1 | 1) {
  const exam = await requireMyExam(examiner, examId);
  requireEditable(exam);
  const questions = await questionsOf(exam._id);
  const from = questions.findIndex((q) => q.id === questionId);
  if (from === -1) throw new AppError(404, "Question not found.");
  const to = from + direction;
  if (to >= 0 && to < questions.length) {
    const [a, b] = [questions[from], questions[to]];
    [a.order, b.order] = [b.order, a.order];
    await Promise.all([a.save(), b.save()]);
    await touch(exam);
  }
  return viewOne(examiner, exam);
}

/* ---------------------------- join requests -------------------------- */

/** Join requests for my exams, newest first (use case: Accept or reject requests). */
export async function listJoinRequests(examiner: UserDocument) {
  const exams = await Exam.find({ createdBy: examiner._id }, { title: 1, courseCode: 1 });
  const requests = await JoinRequest.find({ examId: { $in: exams.map((e) => e._id) } })
    .sort({ requestedAt: -1 })
    .populate<{ studentId: UserDocument }>("studentId", "name email registrationNo");

  return requests.flatMap((r) => {
    const exam = exams.find((e) => e._id.equals(r.examId));
    if (!exam || !r.studentId) return [];
    return [
      {
        id: r.id as string,
        examId: exam.id as string,
        examTitle: exam.title,
        courseCode: exam.courseCode,
        studentName: r.studentId.name,
        studentEmail: r.studentId.email,
        registrationNo: r.studentId.registrationNo ?? "—",
        requestedAt: r.requestedAt.toISOString(),
        status: r.status,
        decidedAt: r.decidedAt?.toISOString() ?? null,
      },
    ];
  });
}

export async function decideJoinRequest(examiner: UserDocument, requestId: string, decision: "approved" | "rejected") {
  const request = Types.ObjectId.isValid(requestId) ? await JoinRequest.findById(requestId) : null;
  if (!request) throw new AppError(404, "Request not found.");
  await requireMyExam(examiner, request.examId.toString()); // only for my own exams
  request.status = decision;
  request.decidedAt = new Date();
  request.decidedBy = examiner._id;
  await request.save();
  await audit(examiner._id, `join_request.${decision}`, { type: "JoinRequest", id: request._id });
}

/* ------------------------------ attempts ----------------------------- */

/** Every attempt on my exams, including ones still in progress. Examiners always see marks. */
export async function listAttempts(examiner: UserDocument) {
  const exams = await Exam.find({ createdBy: examiner._id });
  const examIds = exams.map((e) => e._id);
  await finalizeExpiredAttempts({ examId: { $in: examIds } });

  const [attempts, questions] = await Promise.all([
    ExamAttempt.find({ examId: { $in: examIds } }).sort({ startedAt: -1 }),
    Question.find({ examId: { $in: examIds } }),
  ]);
  const students = await User.find({ _id: { $in: attempts.map((a) => a.studentId) } });

  return attempts.flatMap((attempt) => {
    const exam = exams.find((e) => e._id.equals(attempt.examId));
    const student = students.find((s) => s._id.equals(attempt.studentId));
    if (!exam || !student) return [];
    const ordered = attempt.questionIds.flatMap((id) => questions.filter((q) => q._id.equals(id)));
    return [attemptView(attempt, exam, ordered, student, true)];
  });
}
