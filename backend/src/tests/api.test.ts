/**
 * Automated API tests for Iteration 1.
 *
 * They run the real Express app against a SEPARATE test database
 * (exam_proctoring_test), which is wiped before the tests start, so your
 * normal data is never touched. MongoDB must be running (docker compose up -d).
 *
 *   npm test
 *
 * The main test follows the completion criteria: an examiner creates and
 * publishes an exam, a student joins with the Exam ID, gets approved,
 * attempts the questions and submits, and the submission is stored and marked.
 */
import "./setup.js"; // must stay first: switches to the test database

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import { AuditLog } from "../models/AuditLog.js";
import { Exam } from "../models/Exam.js";
import { ExamAttempt } from "../models/ExamAttempt.js";

const api = request(app);
const PASSWORD = "Secret123";

async function registerUser(name: string, email: string, role: "student" | "examiner") {
  const res = await api.post("/api/auth/register").send({ name, email, password: PASSWORD, role });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data.token as string;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const EXAM_DETAILS = {
  title: "Test Exam",
  courseCode: "CS-101",
  courseName: "Testing 101",
  description: "",
  durationMinutes: 30,
  passPercent: 50,
  instructions: "Line one\n\nLine two",
  webcamRequired: true,
  fullScreenRequired: true,
  tabSwitchMonitoring: true,
  releaseResultsImmediately: false,
};

const question = (text: string, correctIndex: number, marks = 2) => ({
  text,
  options: [{ text: "Option A" }, { text: "Option B" }, { text: "Option C" }],
  correctIndex,
  marks,
});

/** Pretend time has passed so the exam is open now (the schedule API only accepts future times). */
async function openExamNow(examId: string) {
  await Exam.updateOne({ _id: examId }, { startTime: new Date(Date.now() - 60_000) });
}

let examinerToken: string;
let otherExaminerToken: string;
let studentToken: string;
let secondStudentToken: string;

before(async () => {
  await mongoose.connect(process.env.MONGO_URI!);
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
  examinerToken = await registerUser("Test Examiner", "examiner@test.edu", "examiner");
  otherExaminerToken = await registerUser("Other Examiner", "other@test.edu", "examiner");
  studentToken = await registerUser("Test Student", "student@test.edu", "student");
  secondStudentToken = await registerUser("Second Student", "student2@test.edu", "student");
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("authentication and role-based access (FR-01, FR-02)", () => {
  test("login works and wrong passwords are refused", async () => {
    const ok = await api.post("/api/auth/login").send({ email: "STUDENT@test.edu", password: PASSWORD });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.user.role, "student");
    assert.equal(ok.body.data.user.passwordHash, undefined);

    const bad = await api.post("/api/auth/login").send({ email: "student@test.edu", password: "Wrong1234" });
    assert.equal(bad.status, 401);
  });

  test("routes need a login and the right role", async () => {
    assert.equal((await api.get("/api/student/exams")).status, 401);
    assert.equal((await api.get("/api/examiner/exams").set(auth(studentToken))).status, 403);
    assert.equal((await api.get("/api/student/exams").set(auth(examinerToken))).status, 403);
  });

  test("logout makes the token unusable (FR-03)", async () => {
    const login = await api.post("/api/auth/login").send({ email: "student2@test.edu", password: PASSWORD });
    const token = login.body.data.token;
    assert.equal((await api.post("/api/auth/logout").set(auth(token))).status, 200);
    assert.equal((await api.get("/api/auth/me").set(auth(token))).status, 401);
    // Get a fresh token for later tests.
    const again = await api.post("/api/auth/login").send({ email: "student2@test.edu", password: PASSWORD });
    secondStudentToken = again.body.data.token;
  });
});

describe("complete examination flow", () => {
  let examId: string;
  let code: string;
  let questionIds: string[];
  let attemptId: string;

  test("examiner creates a draft exam (invalid data is rejected)", async () => {
    const invalid = await api
      .post("/api/examiner/exams")
      .set(auth(examinerToken))
      .send({ ...EXAM_DETAILS, courseCode: "nope", durationMinutes: 1 });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.errors.courseCode);
    assert.ok(invalid.body.errors.durationMinutes);

    const res = await api.post("/api/examiner/exams").set(auth(examinerToken)).send(EXAM_DETAILS);
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "draft");
    assert.equal(res.body.data.code, null);
    assert.deepEqual(res.body.data.instructions, ["Line one", "Line two"]);
    examId = res.body.data.id;
  });

  test("other examiners cannot see or change it", async () => {
    assert.equal((await api.get(`/api/examiner/exams/${examId}`).set(auth(otherExaminerToken))).status, 404);
    const del = await api.delete(`/api/examiner/exams/${examId}`).set(auth(otherExaminerToken));
    assert.equal(del.status, 404);
  });

  test("publishing needs questions and a schedule", async () => {
    const res = await api.post(`/api/examiner/exams/${examId}/publish`).set(auth(examinerToken));
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Add at least one question/);
  });

  test("examiner adds, edits and reorders questions", async () => {
    const dup = await api
      .post(`/api/examiner/exams/${examId}/questions`)
      .set(auth(examinerToken))
      .send({ ...question("Duplicate options?", 0), options: [{ text: "Same" }, { text: "same" }] });
    assert.equal(dup.status, 400);

    await api.post(`/api/examiner/exams/${examId}/questions`).set(auth(examinerToken)).send(question("Question one?", 0));
    await api.post(`/api/examiner/exams/${examId}/questions`).set(auth(examinerToken)).send(question("Question two?", 1));
    const third = await api
      .post(`/api/examiner/exams/${examId}/questions`)
      .set(auth(examinerToken))
      .send(question("Question three?", 2, 4));
    assert.equal(third.status, 201);
    assert.equal(third.body.data.questions.length, 3);
    assert.equal(third.body.data.totalMarks, 8);

    const [q1, q2] = third.body.data.questions;
    const edited = await api
      .put(`/api/examiner/exams/${examId}/questions/${q2.id}`)
      .set(auth(examinerToken))
      .send(question("Question two (edited)?", 1));
    assert.equal(edited.body.data.questions[1].text, "Question two (edited)?");

    const moved = await api
      .post(`/api/examiner/exams/${examId}/questions/${q2.id}/move`)
      .set(auth(examinerToken))
      .send({ direction: -1 });
    assert.deepEqual(
      moved.body.data.questions.map((q: { id: string }) => q.id).slice(0, 2),
      [q2.id, q1.id],
    );
    questionIds = moved.body.data.questions.map((q: { id: string }) => q.id);
  });

  test("schedule rules are checked on the server", async () => {
    const past = await api
      .put(`/api/examiner/exams/${examId}/schedule`)
      .set(auth(examinerToken))
      .send({ startTime: new Date(Date.now() - 3_600_000).toISOString(), endTime: new Date().toISOString() });
    assert.equal(past.status, 400);

    const start = Date.now() + 3_600_000;
    const tooShort = await api
      .put(`/api/examiner/exams/${examId}/schedule`)
      .set(auth(examinerToken))
      .send({ startTime: new Date(start).toISOString(), endTime: new Date(start + 10 * 60_000).toISOString() });
    assert.equal(tooShort.status, 400);

    const ok = await api
      .put(`/api/examiner/exams/${examId}/schedule`)
      .set(auth(examinerToken))
      .send({ startTime: new Date(start).toISOString(), endTime: new Date(start + 2 * 3_600_000).toISOString() });
    assert.equal(ok.status, 200);
  });

  test("publishing generates a unique Exam ID", async () => {
    const res = await api.post(`/api/examiner/exams/${examId}/publish`).set(auth(examinerToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "scheduled");
    assert.match(res.body.data.code, /^CS101-[A-Z2-9]{4}$/);
    code = res.body.data.code;
  });

  test("student joins with the Exam ID (wrong IDs and repeats are refused)", async () => {
    const wrong = await api.post("/api/student/join-requests").set(auth(studentToken)).send({ code: "NOPE-1234" });
    assert.equal(wrong.status, 404);

    const res = await api.post("/api/student/join-requests").set(auth(studentToken)).send({ code: code.toLowerCase() });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.accessStatus, "awaiting_approval");

    const again = await api.post("/api/student/join-requests").set(auth(studentToken)).send({ code });
    assert.equal(again.status, 409);

    await api.post("/api/student/join-requests").set(auth(secondStudentToken)).send({ code });
  });

  test("student cannot start before the examiner approves", async () => {
    await openExamNow(examId);
    const res = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
    assert.equal(res.status, 403);
  });

  test("examiner accepts one request and rejects the other", async () => {
    const list = await api.get("/api/examiner/join-requests").set(auth(examinerToken));
    assert.equal(list.body.data.length, 2);
    for (const r of list.body.data) {
      const decision = r.studentEmail === "student@test.edu" ? "approved" : "rejected";
      const res = await api.patch(`/api/examiner/join-requests/${r.id}`).set(auth(examinerToken)).send({ decision });
      assert.equal(res.status, 200);
    }
    const rejected = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(secondStudentToken));
    assert.equal(rejected.status, 403);
  });

  test("student starts the exam: questions come WITHOUT answers and the timer is set by the server", async () => {
    const res = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
    assert.equal(res.status, 200);
    const session = res.body.data;
    attemptId = session.attemptId;
    assert.equal(session.questions.length, 3);
    assert.ok(!JSON.stringify(session).includes("correctIndex"));
    const minutes = (new Date(session.endsAt).getTime() - new Date(session.startedAt).getTime()) / 60_000;
    assert.equal(Math.round(minutes), 30);
  });

  test("answers are auto-saved, validated, and survive a refresh (resume)", async () => {
    const [first, second] = questionIds;
    const bad = await api
      .put(`/api/student/attempts/${attemptId}/answers/${first}`)
      .set(auth(studentToken))
      .send({ optionId: `${first}-o9` });
    assert.equal(bad.status, 400);

    // Question order after the move: [q2 (correct B), q1 (correct A), q3 (correct C)].
    await api.put(`/api/student/attempts/${attemptId}/answers/${first}`).set(auth(studentToken)).send({ optionId: `${first}-o2` });
    await api.put(`/api/student/attempts/${attemptId}/answers/${second}`).set(auth(studentToken)).send({ optionId: `${second}-o3` });
    await api.put(`/api/student/attempts/${attemptId}/flags/${second}`).set(auth(studentToken)).send({ flagged: true });

    const resumed = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
    assert.equal(resumed.body.data.attemptId, attemptId);
    assert.equal(resumed.body.data.answers[first], `${first}-o2`);
    assert.deepEqual(resumed.body.data.flagged, [second]);
  });

  test("other students cannot touch this attempt", async () => {
    const res = await api
      .put(`/api/student/attempts/${attemptId}/answers/${questionIds[0]}`)
      .set(auth(secondStudentToken))
      .send({ optionId: null });
    assert.equal(res.status, 404);
  });

  test("submitting stores and marks the attempt; marks stay hidden until released", async () => {
    const res = await api.post(`/api/student/attempts/${attemptId}/submit`).set(auth(studentToken)).send({});
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "submitted");
    assert.equal(res.body.data.answeredCount, 2);
    assert.equal(res.body.data.score, null); // not released yet

    const stored = await ExamAttempt.findById(attemptId);
    assert.equal(stored?.status, "submitted");
    assert.equal(stored?.score, 2); // first answer right (2 marks), second wrong
    assert.equal(stored?.correctCount, 1);
    assert.equal(stored?.incorrectCount, 1);

    const twice = await api.post(`/api/student/attempts/${attemptId}/submit`).set(auth(studentToken)).send({});
    assert.equal(twice.status, 200);

    const late = await api
      .put(`/api/student/attempts/${attemptId}/answers/${questionIds[2]}`)
      .set(auth(studentToken))
      .send({ optionId: `${questionIds[2]}-o3` });
    assert.equal(late.status, 409);

    const restart = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
    assert.equal(restart.status, 409);
  });

  test("examiner sees the result; student sees it after release", async () => {
    const attempts = await api.get("/api/examiner/attempts").set(auth(examinerToken));
    const mine = attempts.body.data.find((a: { id: string }) => a.id === attemptId);
    assert.equal(mine.score, 2);
    assert.equal(mine.totalMarks, 8);

    await api.put(`/api/examiner/exams/${examId}/results-release`).set(auth(examinerToken)).send({ released: true });
    const result = await api.get(`/api/student/attempts/${attemptId}`).set(auth(studentToken));
    assert.equal(result.body.data.score, 2);
    assert.equal(result.body.data.review.length, 3);
    assert.equal(result.body.data.review[2].yourAnswer, null);
  });

  test("a live exam can't be edited and an attempted exam can't be deleted", async () => {
    const edit = await api.put(`/api/examiner/exams/${examId}`).set(auth(examinerToken)).send(EXAM_DETAILS);
    assert.equal(edit.status, 409);
    const del = await api.delete(`/api/examiner/exams/${examId}`).set(auth(examinerToken));
    assert.equal(del.status, 409);
  });
});

describe("timer enforcement", () => {
  test("an attempt left open after time runs out is submitted automatically", async () => {
    const exam = await api.post("/api/examiner/exams").set(auth(examinerToken)).send({ ...EXAM_DETAILS, title: "Timer Exam" });
    const examId = exam.body.data.id;
    await api.post(`/api/examiner/exams/${examId}/questions`).set(auth(examinerToken)).send(question("Only question?", 0));
    const start = Date.now() + 3_600_000;
    await api
      .put(`/api/examiner/exams/${examId}/schedule`)
      .set(auth(examinerToken))
      .send({ startTime: new Date(start).toISOString(), endTime: new Date(start + 3_600_000).toISOString() });
    const published = await api.post(`/api/examiner/exams/${examId}/publish`).set(auth(examinerToken));
    await api.post("/api/student/join-requests").set(auth(studentToken)).send({ code: published.body.data.code });
    const requests = await api.get("/api/examiner/join-requests").set(auth(examinerToken));
    const pending = requests.body.data.find((r: { examId: string }) => r.examId === examId);
    await api.patch(`/api/examiner/join-requests/${pending.id}`).set(auth(examinerToken)).send({ decision: "approved" });
    await openExamNow(examId);

    const session = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
    const attemptId = session.body.data.attemptId;

    // The student disappears and the time (plus grace period) runs out.
    await ExamAttempt.updateOne({ _id: attemptId }, { endsAt: new Date(Date.now() - 5 * 60_000) });

    const save = await api
      .put(`/api/student/attempts/${attemptId}/answers/${session.body.data.questions[0].id}`)
      .set(auth(studentToken))
      .send({ optionId: null });
    assert.equal(save.status, 409);

    const history = await api.get("/api/student/attempts").set(auth(studentToken));
    const attempt = history.body.data.find((a: { id: string }) => a.id === attemptId);
    assert.equal(attempt.status, "auto_submitted");
  });
});

/** Creates a published exam that is open now, with the test student approved, and starts an attempt. */
async function liveAttempt(title: string) {
  const exam = await api.post("/api/examiner/exams").set(auth(examinerToken)).send({ ...EXAM_DETAILS, title });
  const examId = exam.body.data.id;
  await api.post(`/api/examiner/exams/${examId}/questions`).set(auth(examinerToken)).send(question("Only question?", 0));
  const start = Date.now() + 3_600_000;
  await api
    .put(`/api/examiner/exams/${examId}/schedule`)
    .set(auth(examinerToken))
    .send({ startTime: new Date(start).toISOString(), endTime: new Date(start + 3_600_000).toISOString() });
  const published = await api.post(`/api/examiner/exams/${examId}/publish`).set(auth(examinerToken));
  await api.post("/api/student/join-requests").set(auth(studentToken)).send({ code: published.body.data.code });
  const requests = await api.get("/api/examiner/join-requests").set(auth(examinerToken));
  const pending = requests.body.data.find((r: { examId: string }) => r.examId === examId);
  await api.patch(`/api/examiner/join-requests/${pending.id}`).set(auth(examinerToken)).send({ decision: "approved" });
  await openExamNow(examId);
  const session = await api.post(`/api/student/exams/${examId}/attempt`).set(auth(studentToken));
  return { examId, attemptId: session.body.data.attemptId as string };
}

describe("monitoring events and reviews (FR-15 to FR-20)", () => {
  let eventId: string;

  test("the exam page records browser events; students can't fake CV events", async () => {
    const { attemptId } = await liveAttempt("Monitoring Exam");
    const ok = await api
      .post(`/api/student/attempts/${attemptId}/events`)
      .set(auth(studentToken))
      .send({ eventType: "tab_switch", details: "Left the exam tab for 4 seconds." });
    assert.equal(ok.status, 201);

    const fake = await api
      .post(`/api/student/attempts/${attemptId}/events`)
      .set(auth(studentToken))
      .send({ eventType: "multiple_faces", details: "" });
    assert.equal(fake.status, 400);

    const notMine = await api
      .post(`/api/student/attempts/${attemptId}/events`)
      .set(auth(secondStudentToken))
      .send({ eventType: "tab_switch" });
    assert.equal(notMine.status, 404);
  });

  test("the examiner sees the event with severity and source", async () => {
    const res = await api.get("/api/examiner/events").set(auth(examinerToken));
    assert.equal(res.status, 200);
    const event = res.body.data.find((e: { eventType: string }) => e.eventType === "tab_switch");
    assert.equal(event.source, "browser");
    assert.equal(event.severity, "medium");
    assert.equal(event.isDemo, false);
    assert.equal(event.review.status, "pending");
    eventId = event.id;

    const other = await api.get(`/api/examiner/events/${eventId}`).set(auth(otherExaminerToken));
    assert.equal(other.status, 404);
  });

  test("the examiner reviews it with feedback, and the action is audited", async () => {
    const tooShort = await api
      .put(`/api/examiner/events/${eventId}/review`)
      .set(auth(examinerToken))
      .send({ status: "dismissed", feedback: "ok" });
    assert.equal(tooShort.status, 400);

    const res = await api
      .put(`/api/examiner/events/${eventId}/review`)
      .set(auth(examinerToken))
      .send({ status: "dismissed", feedback: "Short absence, not suspicious." });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.review.status, "dismissed");
    assert.equal(res.body.data.review.reviewerName, "Test Examiner");

    assert.ok(await AuditLog.exists({ action: "event.dismissed", targetId: eventId }));
  });
});
