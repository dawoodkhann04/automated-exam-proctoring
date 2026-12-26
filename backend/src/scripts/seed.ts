import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { env } from "../config/env.js";
import { Exam } from "../models/Exam.js";
import { ExamAttempt } from "../models/ExamAttempt.js";
import { AuditLog } from "../models/AuditLog.js";
import { JoinRequest } from "../models/JoinRequest.js";
import { MonitoringEvent } from "../models/MonitoringEvent.js";
import { Question } from "../models/Question.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { optionId } from "../utils/examRules.js";
import { EVENT_SEVERITY, sourceOf, type EventType } from "../utils/monitoringRules.js";
import { DEMO_QUESTIONS, type DemoQuestion } from "./demoQuestions.js";

/**
 * Fills the database with demo data so every screen has something to show.
 *
 *   npm run seed            → adds what's missing (safe to run many times)
 *   npm run seed -- --reset → deletes ALL exams, questions, requests,
 *                             attempts and monitoring data first, then adds
 *                             fresh demo data
 *                             (user accounts are kept)
 *
 * Times are relative to "now", so there is always a live exam to try.
 * All demo accounts use the password Password123.
 */

const DEMO_PASSWORD = "Password123";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const fromNow = (ms: number) => new Date(Date.now() + ms);

const INSTRUCTIONS = [
  "You have one attempt. Once you submit, you cannot change your answers.",
  "The timer starts as soon as you click Start Examination and cannot be paused.",
  "Your answers are saved automatically. If the timer reaches zero, the exam is submitted automatically.",
  "Keep your face clearly visible to the webcam for the whole examination.",
  "Do not switch tabs, minimise the browser or open other applications.",
  "Mobile phones, notes, books and other people are not allowed in the room.",
  "Suspicious activity is recorded for review by your examiner. It does not automatically fail you.",
];

const ALGO_QUESTIONS: DemoQuestion[] = [
  { text: "What is the worst-case time complexity of bubble sort?", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], correct: 2, marks: 2 },
  { text: "Which sorting algorithm uses divide and conquer?", options: ["Bubble sort", "Merge sort", "Selection sort", "Insertion sort"], correct: 1, marks: 2 },
  { text: "Big-O notation describes an algorithm's…", options: ["Exact running time", "Upper bound on growth", "Memory address", "Best case only"], correct: 1, marks: 2 },
];

const USERS = [
  { key: "student", name: "Ayesha Khan", email: "student@demo.edu", role: "student", registrationNo: "FA22-BCS-045" },
  { key: "bilal", name: "Bilal Ahmed", email: "bilal@demo.edu", role: "student", registrationNo: "FA22-BCS-012" },
  { key: "fatima", name: "Fatima Noor", email: "fatima@demo.edu", role: "student", registrationNo: "FA22-BCS-077" },
  { key: "examiner", name: "Dr. Imran Ali", email: "examiner@demo.edu", role: "examiner" },
  { key: "hina", name: "Ms. Hina Raza", email: "hina@demo.edu", role: "examiner" },
] as const;
type UserKey = (typeof USERS)[number]["key"];

async function seedUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const ids = {} as Record<UserKey, Types.ObjectId>;
  for (const { key, ...demo } of USERS) {
    const { registrationNo, ...fields } = demo as typeof demo & { registrationNo?: string };
    const result = await User.findOneAndUpdate(
      { email: demo.email },
      // Existing accounts keep their password and name; demo students get their registration number.
      { $setOnInsert: { ...fields, passwordHash }, ...(registrationNo && { $set: { registrationNo } }) },
      { upsert: true, returnDocument: "after", includeResultMetadata: true },
    );
    ids[key] = result.value!._id;
    console.log(`  user ${demo.email}: ${result.lastErrorObject?.updatedExisting ? "already exists" : "created"}`);
  }
  return ids;
}

interface DemoExam {
  title: string;
  courseCode: string;
  courseName: string;
  description: string;
  durationMinutes: number;
  owner: UserKey;
  questions: DemoQuestion[];
  /** null = draft with no schedule */
  window: { start: Date; end: Date } | null;
  published: boolean;
  code: string | null;
  resultsReleased?: boolean;
}

async function createExam(owner: Types.ObjectId, demo: DemoExam) {
  const exam = await Exam.create({
    title: demo.title,
    courseCode: demo.courseCode,
    courseName: demo.courseName,
    description: demo.description,
    durationMinutes: demo.durationMinutes,
    passPercent: 50,
    instructions: INSTRUCTIONS,
    startTime: demo.window?.start ?? null,
    endTime: demo.window?.end ?? null,
    published: demo.published,
    code: demo.code,
    resultsReleased: demo.resultsReleased ?? false,
    createdBy: owner,
  });
  const questions = await Question.insertMany(
    demo.questions.map((q, order) => ({
      examId: exam._id,
      questionText: q.text,
      options: q.options,
      correctIndex: q.correct,
      marks: q.marks,
      order,
    })),
  );
  return { exam, questions };
}

async function seedExams(users: Record<UserKey, Types.ObjectId>) {
  if (await Exam.exists({ createdBy: users.examiner })) {
    console.log("  demo exams already exist (use --reset to recreate them)");
    return;
  }

  const ds = DEMO_QUESTIONS["exam-ds-mid"];
  const make = (demo: DemoExam) => createExam(users[demo.owner], demo);

  // Live right now: the demo student is approved and can start it.
  const dsMid = await make({
    title: "Data Structures — Midterm",
    courseCode: "CS-201",
    courseName: "Data Structures & Algorithms",
    description: "Covers arrays, linked lists, stacks, queues, recursion and binary trees (weeks 1–7).",
    durationMinutes: 60,
    owner: "examiner",
    questions: ds,
    window: { start: fromNow(-1 * HOUR), end: fromNow(5 * HOUR) },
    published: true,
    code: "CS201-7K2P",
  });
  // Opens in two days.
  const dbMid = await make({
    title: "Database Systems — Midterm",
    courseCode: "CS-310",
    courseName: "Database Systems",
    description: "ER modelling, relational algebra, SQL and normalisation.",
    durationMinutes: 75,
    owner: "examiner",
    questions: ds.slice(0, 5).map((q) => ({ ...q, text: `${q.text} (sample)` })),
    window: { start: fromNow(2 * DAY), end: fromNow(2 * DAY + 3 * HOUR) },
    published: true,
    code: "CS310-4F7K",
  });
  // Finished last week, results released.
  const dsQuiz = await make({
    title: "Data Structures — Quiz 1",
    courseCode: "CS-201",
    courseName: "Data Structures & Algorithms",
    description: "Arrays, linked lists and complexity basics (weeks 1–3).",
    durationMinutes: 20,
    owner: "examiner",
    questions: ds.slice(0, 10),
    window: { start: fromNow(-6 * DAY), end: fromNow(-6 * DAY + HOUR) },
    published: true,
    code: "CS201-Q1AB",
    resultsReleased: true,
  });
  // A draft the examiner is still writing.
  await make({
    title: "Algorithms — Quiz 1",
    courseCode: "CS-202",
    courseName: "Design & Analysis of Algorithms",
    description: "Asymptotic notation and basic sorting algorithms.",
    durationMinutes: 30,
    owner: "examiner",
    questions: ALGO_QUESTIONS,
    window: null,
    published: false,
    code: null,
  });
  // Exams by a second examiner.
  const osQuiz = await make({
    title: "Operating Systems — Quiz 3",
    courseCode: "CS-305",
    courseName: "Operating Systems",
    description: "Process scheduling, deadlocks and synchronisation.",
    durationMinutes: 30,
    owner: "hina",
    questions: DEMO_QUESTIONS["exam-os-q3"],
    window: { start: fromNow(-1 * DAY), end: fromNow(1 * DAY) },
    published: true,
    code: "CS305-3MZQ",
  });
  const laQuiz = await make({
    title: "Linear Algebra — Quiz 2",
    courseCode: "MTH-202",
    courseName: "Linear Algebra",
    description: "Matrices, determinants and systems of linear equations.",
    durationMinutes: 20,
    owner: "hina",
    questions: DEMO_QUESTIONS["exam-la-q2"],
    window: { start: fromNow(1 * DAY), end: fromNow(1 * DAY + 2 * HOUR) },
    published: true,
    code: "MTH202-9TBC",
  });

  // Join requests (Enter Exam ID → Request to join → examiner decision).
  const request = (exam: { exam: { _id: Types.ObjectId } }, student: UserKey, status: string, hoursAgo: number) => ({
    examId: exam.exam._id,
    studentId: users[student],
    status,
    requestedAt: fromNow(-hoursAgo * HOUR),
    decidedAt: status === "awaiting_approval" ? null : fromNow(-hoursAgo * HOUR + 30 * MINUTE),
  });
  await JoinRequest.insertMany([
    request(dsMid, "student", "approved", 30),
    request(dsMid, "bilal", "awaiting_approval", 0.2),
    request(dsMid, "fatima", "approved", 20),
    request(dbMid, "student", "approved", 20),
    request(dsQuiz, "student", "approved", 8 * 24),
    request(dsQuiz, "fatima", "approved", 8 * 24),
    request(osQuiz, "student", "approved", 26),
    request(laQuiz, "student", "awaiting_approval", 2),
  ]);

  // Two finished attempts on Quiz 1, already marked.
  const finishedAttempt = async (student: UserKey, correctPattern: (i: number) => boolean | null) => {
    const startedAt = new Date(dsQuiz.exam.startTime!.getTime() + 5 * MINUTE);
    const answers = new Map<string, string>();
    let score = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    dsQuiz.questions.forEach((q, i) => {
      const right = correctPattern(i);
      if (right === null) return; // left unanswered
      const index = right ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      answers.set(q.id, optionId(q.id, index));
      if (right) {
        correctCount++;
        score += q.marks;
      } else incorrectCount++;
    });
    return ExamAttempt.create({
      examId: dsQuiz.exam._id,
      studentId: users[student],
      status: "submitted",
      startedAt,
      endsAt: new Date(startedAt.getTime() + 20 * MINUTE),
      submittedAt: new Date(startedAt.getTime() + 18 * MINUTE),
      questionIds: dsQuiz.questions.map((q) => q._id),
      answers,
      score,
      totalMarks: dsQuiz.questions.reduce((sum, q) => sum + q.marks, 0),
      correctCount,
      incorrectCount,
    });
  };
  const ayeshaQuiz = await finishedAttempt("student", (i) => (i === 8 ? null : i !== 4)); // 8 right, 1 wrong, 1 blank
  const fatimaQuiz = await finishedAttempt("fatima", (i) => i % 3 !== 0); // 6 right, 4 wrong

  // Fatima is writing the live midterm right now (shows on Live Monitoring).
  const startedAt = fromNow(-12 * MINUTE);
  const fatimaLive = await ExamAttempt.create({
    examId: dsMid.exam._id,
    studentId: users.fatima,
    startedAt,
    endsAt: new Date(startedAt.getTime() + 60 * MINUTE),
    questionIds: dsMid.questions.map((q) => q._id),
    answers: new Map(dsMid.questions.slice(0, 6).map((q) => [q.id, optionId(q.id, q.correctIndex)])),
  });

  /*
   * DEMO monitoring events (isDemo: true). They show what the review screens
   * look like. Real browser events are recorded by the exam page; real
   * computer-vision events will come from the CV service in Iteration 2.
   */
  const event = async (
    attempt: { _id: Types.ObjectId; examId: Types.ObjectId; studentId: Types.ObjectId; startedAt: Date },
    eventType: EventType,
    minutesIn: number,
    details: string,
    review?: { status: "confirmed" | "dismissed"; feedback: string },
  ) => {
    const created = await MonitoringEvent.create({
      examId: attempt.examId,
      attemptId: attempt._id,
      studentId: attempt.studentId,
      eventType,
      source: sourceOf(eventType),
      severity: EVENT_SEVERITY[eventType],
      timestamp: new Date(attempt.startedAt.getTime() + minutesIn * MINUTE),
      details,
      evidencePath: sourceOf(eventType) === "cv_service" ? `evidence/${attempt._id}/${minutesIn}.jpg` : null,
      isDemo: true,
    });
    if (review) {
      await Review.create({
        eventId: created._id,
        reviewerId: users.examiner,
        reviewStatus: review.status,
        feedback: review.feedback,
        reviewedAt: new Date(created.timestamp.getTime() + DAY),
      });
    }
  };
  await event(ayeshaQuiz, "tab_switch", 6, "Left the exam tab for 2 seconds.", {
    status: "dismissed",
    feedback: "Very short, probably a notification. Not suspicious.",
  });
  await event(ayeshaQuiz, "gaze_away", 11, "Looked down for about 15 seconds.", {
    status: "dismissed",
    feedback: "Looking at the keyboard.",
  });
  await event(fatimaQuiz, "multiple_faces", 5, "Two faces in frame for about 20 seconds.", {
    status: "confirmed",
    feedback: "A second person is visible next to the student.",
  });
  await event(fatimaQuiz, "prohibited_object", 9, "Possible mobile phone in the student's hand.");
  await event(fatimaLive, "tab_switch", 4, "Left the exam tab for 12 seconds.");
  await event(fatimaLive, "face_absent", 9, "No face detected for 9 seconds.");

  console.log("  demo exams, questions, join requests, attempts and monitoring events created");
}

async function seed() {
  const reset = process.argv.includes("--reset");
  await mongoose.connect(env.MONGO_URI);
  console.log(`Seeding ${mongoose.connection.name}${reset ? " (reset)" : ""}…`);

  if (reset) {
    await Promise.all([
      Exam.deleteMany({}),
      Question.deleteMany({}),
      JoinRequest.deleteMany({}),
      ExamAttempt.deleteMany({}),
      MonitoringEvent.deleteMany({}),
      Review.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
    console.log("  removed all exams, questions, requests, attempts, events, reviews and audit logs");
  }

  const users = await seedUsers();
  await seedExams(users);
  await mongoose.disconnect();
  console.log("Done. Demo password for every account: " + DEMO_PASSWORD);
}

seed().catch(async (error) => {
  console.error("Seeding failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
