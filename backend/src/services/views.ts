import type { ExamDocument } from "../models/Exam.js";
import type { AttemptDocument } from "../models/ExamAttempt.js";
import type { JoinRequestStatus } from "../models/JoinRequest.js";
import type { QuestionDocument } from "../models/Question.js";
import type { UserDocument } from "../models/User.js";
import { OPTION_LABELS, examStatus, optionId, passingMarks } from "../utils/examRules.js";

/**
 * Turns database records into the exact JSON shapes the frontend uses
 * (frontend/src/types/exam.ts and examiner.ts), so pages didn't need changes.
 *
 * SECURITY: only the examiner views include correctIndex. Student views never
 * contain the answer key, and hide marks until results are released.
 */

const iso = (date: Date | null | undefined) => (date ? date.toISOString() : null);
const totalOf = (questions: QuestionDocument[]) => questions.reduce((sum, q) => sum + q.marks, 0);

/* ----------------------------- Examiner ----------------------------- */

export interface ExamCounts {
  pendingRequestCount: number;
  approvedStudentCount: number;
  attemptCount: number;
}

export function examinerExamView(
  exam: ExamDocument,
  questions: QuestionDocument[],
  examiner: Pick<UserDocument, "name" | "email">,
  counts: ExamCounts,
) {
  const totalMarks = totalOf(questions);
  return {
    id: exam.id as string,
    code: exam.code ?? null,
    title: exam.title,
    courseCode: exam.courseCode,
    courseName: exam.courseName,
    description: exam.description ?? "",
    examinerName: examiner.name,
    examinerEmail: examiner.email,
    durationMinutes: exam.durationMinutes,
    passPercent: exam.passPercent,
    startTime: iso(exam.startTime),
    endTime: iso(exam.endTime),
    published: exam.published,
    resultsReleased: exam.resultsReleased,
    releaseResultsImmediately: exam.releaseResultsImmediately,
    instructions: exam.instructions,
    proctoring: {
      webcamRequired: exam.proctoring?.webcamRequired ?? true,
      fullScreenRequired: exam.proctoring?.fullScreenRequired ?? true,
      tabSwitchMonitoring: exam.proctoring?.tabSwitchMonitoring ?? true,
    },
    questions: questions.map((q) => ({
      id: q.id as string,
      text: q.questionText,
      options: q.options,
      correctIndex: q.correctIndex,
      marks: q.marks,
    })),
    createdAt: iso(exam.get("createdAt")),
    updatedAt: iso(exam.get("updatedAt")),
    status: examStatus(exam),
    totalMarks,
    passingMarks: passingMarks(totalMarks, exam.passPercent),
    ...counts,
  };
}

/* ------------------------------ Student ----------------------------- */

export type StudentAttemptState = "none" | "in_progress" | "submitted";

/** An exam as a student sees it: no questions, no answer key. */
export function studentExamView(
  exam: ExamDocument,
  questions: QuestionDocument[],
  examinerName: string,
  accessStatus: JoinRequestStatus,
  attemptState: StudentAttemptState,
) {
  const totalMarks = totalOf(questions);
  return {
    id: exam.id as string,
    code: exam.code ?? "",
    title: exam.title,
    courseCode: exam.courseCode,
    courseName: exam.courseName,
    examinerName,
    description: exam.description ?? "",
    durationMinutes: exam.durationMinutes,
    totalQuestions: questions.length,
    totalMarks,
    passingMarks: passingMarks(totalMarks, exam.passPercent),
    startTime: iso(exam.startTime) ?? "",
    endTime: iso(exam.endTime) ?? "",
    status: examStatus(exam),
    instructions: exam.instructions,
    proctoring: {
      webcamRequired: exam.proctoring?.webcamRequired ?? true,
      fullScreenRequired: exam.proctoring?.fullScreenRequired ?? true,
      tabSwitchMonitoring: exam.proctoring?.tabSwitchMonitoring ?? true,
    },
    releaseResultsImmediately: exam.releaseResultsImmediately,
    accessStatus,
    attemptState,
  };
}

/** Questions in the order the student saw them, WITHOUT the correct answers. */
function studentQuestions(questions: QuestionDocument[]) {
  return questions.map((q, index) => ({
    id: q.id as string,
    number: index + 1,
    text: q.questionText,
    marks: q.marks,
    options: q.options.map((text, i) => ({ id: optionId(q.id, i), label: OPTION_LABELS[i], text })),
  }));
}

/** What the exam page needs to run an attempt (ExamSession in the frontend). */
export function examSessionView(
  attempt: AttemptDocument,
  exam: ExamDocument,
  questions: QuestionDocument[],
  student: UserDocument,
) {
  return {
    attemptId: attempt.id as string,
    examId: exam.id as string,
    examTitle: exam.title,
    courseCode: exam.courseCode,
    startedAt: attempt.startedAt.toISOString(),
    endsAt: attempt.endsAt.toISOString(),
    questions: studentQuestions(questions),
    answers: Object.fromEntries(attempt.answers ?? new Map()),
    flagged: attempt.flagged,
    proctoring: {
      webcamRequired: exam.proctoring?.webcamRequired ?? true,
      fullScreenRequired: exam.proctoring?.fullScreenRequired ?? true,
      tabSwitchMonitoring: exam.proctoring?.tabSwitchMonitoring ?? true,
    },
    studentName: student.name,
    studentEmail: student.email,
    registrationNo: student.registrationNo ?? "—",
  };
}

/** Index of the option the student picked for a question, or null. */
function chosenIndex(attempt: AttemptDocument, questionId: string): number | null {
  const chosen = attempt.answers?.get(questionId);
  const match = chosen?.match(/-o(\d+)$/);
  return match ? Number(match[1]) - 1 : null;
}

/**
 * One attempt with its result (ExamAttempt in the frontend).
 * `showResult` = false hides the marks and per-question review.
 */
export function attemptView(
  attempt: AttemptDocument,
  exam: ExamDocument,
  questions: QuestionDocument[],
  student: Pick<UserDocument, "name" | "email" | "registrationNo">,
  showResult: boolean,
) {
  const totalMarks = attempt.totalMarks ?? totalOf(questions);
  const answeredCount = questions.filter((q) => chosenIndex(attempt, q.id) !== null).length;
  const finished = attempt.status !== "in_progress";
  const reveal = showResult && finished;

  return {
    id: attempt.id as string,
    examId: exam.id as string,
    studentName: student.name,
    studentEmail: student.email,
    registrationNo: student.registrationNo ?? "—",
    examTitle: exam.title,
    courseCode: exam.courseCode,
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: iso(attempt.submittedAt),
    status: attempt.status,
    timeTakenMinutes:
      finished && attempt.submittedAt
        ? Math.max(1, Math.round((attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 60_000))
        : null,
    totalQuestions: questions.length,
    answeredCount,
    totalMarks,
    passingMarks: passingMarks(totalMarks, exam.passPercent),
    resultReleased: reveal,
    score: reveal ? attempt.score : null,
    correctCount: reveal ? attempt.correctCount : null,
    incorrectCount: reveal ? attempt.incorrectCount : null,
    unansweredCount: reveal ? questions.length - answeredCount : null,
    review: reveal
      ? questions.map((q, index) => {
          const chosen = chosenIndex(attempt, q.id);
          const correct = chosen === q.correctIndex;
          return {
            number: index + 1,
            question: q.questionText,
            yourAnswer: chosen === null ? null : (q.options[chosen] ?? null),
            correctAnswer: q.options[q.correctIndex] ?? "—",
            marks: q.marks,
            marksAwarded: correct ? q.marks : 0,
          };
        })
      : [],
  };
}

/** Mark an attempt: count right/wrong answers and add up the marks. */
export function gradeAttempt(attempt: AttemptDocument, questions: QuestionDocument[]) {
  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  for (const q of questions) {
    const chosen = chosenIndex(attempt, q.id);
    if (chosen === null) continue;
    if (chosen === q.correctIndex) {
      correctCount++;
      score += q.marks;
    } else incorrectCount++;
  }
  attempt.score = score;
  attempt.correctCount = correctCount;
  attempt.incorrectCount = incorrectCount;
  attempt.totalMarks = totalOf(questions);
}
