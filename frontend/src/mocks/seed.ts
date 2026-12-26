import { EVENT_TYPES } from "@/config/monitoring"
import type {
  ExamAttempt,
  ExaminerQuestion,
  JoinRequest,
  JoinRequestStatus,
  ManagedExam,
  MonitoringEvent,
  MonitoringEventType,
  ReviewStatus,
} from "@/types"

import { DEMO_STUDENT, MOCK_ATTEMPTS, MOCK_EXAMS, MOCK_JOIN_REQUESTS } from "./exams"
import { QUESTION_BANK, sampleQuestions, type BankQuestion } from "./questions"

/**
 * ⚠️ Starting data for the pretend database (see mockDb.ts).
 *
 * Both portals read and write the SAME data, so when the examiner publishes
 * an exam or accepts a join request, the student sees it, just like with a
 * real backend.
 */


function atHour(daysFromToday: number, hour: number, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

const EXAMINER_EMAILS: Record<string, string> = {
  "Dr. Imran Ali": "examiner@demo.edu", // the demo examiner account
  "Ms. Hina Raza": "hina.raza@university.edu",
  "Dr. Kamran Shah": "kamran.shah@university.edu",
  "Dr. Sana Mir": "sana.mir@university.edu",
}

function toExaminerQuestions(examId: string, bank: BankQuestion[]): ExaminerQuestion[] {
  return bank.map((q, i) => ({
    id: `${examId}-q${i + 1}`,
    text: q.text,
    options: q.options,
    correctIndex: q.correct,
    marks: q.marks,
  }))
}

/** The original student-portal exams, turned into full examiner records. */
function baseExams(): ManagedExam[] {
  const created = atHour(-20, 9)
  return MOCK_EXAMS.map((exam) => ({
    id: exam.id,
    code: exam.code,
    title: exam.title,
    courseCode: exam.courseCode,
    courseName: exam.courseName,
    description: exam.description,
    examinerName: exam.examinerName,
    examinerEmail: EXAMINER_EMAILS[exam.examinerName],
    durationMinutes: exam.durationMinutes,
    passPercent: Math.round((exam.passingMarks / exam.totalMarks) * 100),
    startTime: exam.startTime,
    endTime: exam.endTime,
    published: true,
    resultsReleased: false,
    releaseResultsImmediately: exam.releaseResultsImmediately,
    instructions: exam.instructions,
    proctoring: exam.proctoring,
    questions: toExaminerQuestions(
      exam.id,
      QUESTION_BANK[exam.id] ?? sampleQuestions(exam.totalQuestions, exam.courseName, exam.totalMarks / exam.totalQuestions),
    ),
    createdAt: created,
    updatedAt: created,
  }))
}

/** Two extra exams for the demo examiner: one finished, one still a draft. */
function extraExams(): ManagedExam[] {
  const dsMid = MOCK_EXAMS.find((e) => e.id === "exam-ds-mid")!
  return [
    {
      id: "exam-ds-q1",
      code: "CS201-Q1AB",
      title: "Data Structures — Quiz 1",
      courseCode: "CS-201",
      courseName: "Data Structures & Algorithms",
      description: "Arrays, linked lists and complexity basics (weeks 1–3).",
      examinerName: "Dr. Imran Ali",
      examinerEmail: "examiner@demo.edu",
      durationMinutes: 20,
      passPercent: 50,
      startTime: atHour(-6, 10),
      endTime: atHour(-6, 11),
      published: true,
      resultsReleased: true,
      releaseResultsImmediately: false,
      instructions: dsMid.instructions,
      proctoring: dsMid.proctoring,
      questions: toExaminerQuestions("exam-ds-q1", QUESTION_BANK["exam-ds-mid"].slice(0, 10)),
      createdAt: atHour(-12, 9),
      updatedAt: atHour(-7, 9),
    },
    {
      id: "exam-algo-q1",
      code: null,
      title: "Algorithms — Quiz 1",
      courseCode: "CS-202",
      courseName: "Design & Analysis of Algorithms",
      description: "Asymptotic notation and basic sorting algorithms.",
      examinerName: "Dr. Imran Ali",
      examinerEmail: "examiner@demo.edu",
      durationMinutes: 30,
      passPercent: 50,
      startTime: null,
      endTime: null,
      published: false,
      resultsReleased: false,
      releaseResultsImmediately: false,
      instructions: dsMid.instructions,
      proctoring: dsMid.proctoring,
      questions: [
        {
          id: "exam-algo-q1-q1",
          text: "What is the worst-case time complexity of bubble sort?",
          options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
          correctIndex: 2,
          marks: 2,
        },
        {
          id: "exam-algo-q1-q2",
          text: "Which sorting algorithm uses divide and conquer?",
          options: ["Bubble sort", "Merge sort", "Selection sort", "Insertion sort"],
          correctIndex: 1,
          marks: 2,
        },
        {
          id: "exam-algo-q1-q3",
          text: "Big-O notation describes an algorithm's…",
          options: ["Exact running time", "Upper bound on growth", "Memory address", "Best case only"],
          correctIndex: 1,
          marks: 2,
        },
      ],
      createdAt: atHour(-2, 15),
      updatedAt: atHour(-1, 11),
    },
  ]
}

/** Fake classmates of the demo student. */
const CLASS = [
  { studentName: "Ali Hassan", studentEmail: "ali.hassan@student.edu", registrationNo: "FA22-BCS-012" },
  { studentName: "Bilal Ahmed", studentEmail: "bilal.ahmed@student.edu", registrationNo: "FA22-BCS-019" },
  { studentName: "Fatima Noor", studentEmail: "fatima.noor@student.edu", registrationNo: "FA22-BCS-027" },
  { studentName: "Hamza Tariq", studentEmail: "hamza.tariq@student.edu", registrationNo: "FA22-BCS-031" },
  { studentName: "Zainab Iqbal", studentEmail: "zainab.iqbal@student.edu", registrationNo: "FA22-BCS-038" },
  { studentName: "Usman Javed", studentEmail: "usman.javed@student.edu", registrationNo: "FA22-BCS-052" },
  { studentName: "Maryam Saleem", studentEmail: "maryam.saleem@student.edu", registrationNo: "FA22-BCS-058" },
  { studentName: "Omar Farooq", studentEmail: "omar.farooq@student.edu", registrationNo: "FA22-BCS-063" },
  { studentName: "Sana Yousaf", studentEmail: "sana.yousaf@student.edu", registrationNo: "FA22-BCS-071" },
  { studentName: "Ahmed Raza", studentEmail: "ahmed.raza@student.edu", registrationNo: "FA22-BCS-077" },
]

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

function joinRequests(): JoinRequest[] {
  const list: JoinRequest[] = []
  const add = (examId: string, student: (typeof CLASS)[number], status: JoinRequestStatus, daysAgo: number) =>
    list.push({
      id: `req-${examId}-${student.registrationNo}`,
      examId,
      ...student,
      // Relative to now, so "today's" requests are never in the future (e.g. at 1 a.m.).
      requestedAt: minutesAgo(daysAgo * 24 * 60 + 90 + list.length),
      status,
      decidedAt: status === "awaiting_approval" ? null : minutesAgo(daysAgo * 24 * 60 + 30),
    })

  // The demo student's requests (same as the student portal showed before).
  for (const [examId, status] of Object.entries(MOCK_JOIN_REQUESTS)) add(examId, DEMO_STUDENT, status, 5)
  add("exam-ds-q1", DEMO_STUDENT, "approved", 9)

  // Data Structures — Quiz 1 (finished): the whole class took part.
  CLASS.forEach((s) => add("exam-ds-q1", s, "approved", 9))
  // Data Structures — Midterm (live now): most approved, two late requests waiting.
  CLASS.slice(0, 8).forEach((s) => add("exam-ds-mid", s, "approved", 4))
  CLASS.slice(8).forEach((s) => add("exam-ds-mid", s, "awaiting_approval", 0))
  // Database Systems — Midterm (scheduled): a mix of decisions.
  add("exam-db-mid", CLASS[0], "approved", 3)
  add("exam-db-mid", CLASS[3], "approved", 3)
  add("exam-db-mid", CLASS[1], "awaiting_approval", 1)
  add("exam-db-mid", CLASS[2], "awaiting_approval", 1)
  add("exam-db-mid", CLASS[5], "awaiting_approval", 0)
  add("exam-db-mid", CLASS[7], "rejected", 2)
  return list
}

/** Submitted (and in-progress) attempts by the class, so results pages have data. */
function classAttempts(): ExamAttempt[] {
  const attempts: ExamAttempt[] = []
  const add = (
    examId: string,
    examTitle: string,
    student: (typeof CLASS)[number],
    opts: { status: ExamAttempt["status"]; score: number | null; answered: number; start: string; minutes: number | null },
    exam: { totalQuestions: number; totalMarks: number; passingMarks: number; released: boolean },
  ) => {
    const startMs = new Date(opts.start).getTime()
    const correct = opts.score === null ? null : opts.score / 2
    attempts.push({
      id: `att-${examId}-${student.registrationNo}`,
      examId,
      ...student,
      examTitle,
      courseCode: "CS-201",
      startedAt: opts.start,
      submittedAt: opts.minutes === null ? null : new Date(startMs + opts.minutes * 60_000).toISOString(),
      status: opts.status,
      timeTakenMinutes: opts.minutes,
      totalQuestions: exam.totalQuestions,
      answeredCount: opts.answered,
      totalMarks: exam.totalMarks,
      passingMarks: exam.passingMarks,
      resultReleased: exam.released,
      score: opts.score,
      correctCount: correct,
      incorrectCount: correct === null ? null : opts.answered - correct,
      unansweredCount: correct === null ? null : exam.totalQuestions - opts.answered,
      review: [],
    })
  }

  // Quiz 1: 10 questions × 2 marks.
  const quiz = { totalQuestions: 10, totalMarks: 20, passingMarks: 10, released: true }
  const quizScores = [18, 14, 8, 20, 12, 16, 6, 15, 11, 13]
  CLASS.forEach((student, i) =>
    add(
      "exam-ds-q1",
      "Data Structures — Quiz 1",
      student,
      {
        status: i === 6 ? "auto_submitted" : "submitted",
        score: quizScores[i],
        answered: i === 6 ? 7 : 10,
        start: atHour(-6, 10, i),
        minutes: i === 6 ? 20 : 12 + i,
      },
      quiz,
    ),
  )

  // Midterm (live now): 20 questions × 2 marks; some students still writing.
  const mid = { totalQuestions: 20, totalMarks: 40, passingMarks: 20, released: false }
  const now = Date.now()
  const startedAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[0], { status: "submitted", score: 34, answered: 20, start: startedAgo(55), minutes: 48 }, mid)
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[1], { status: "submitted", score: 22, answered: 18, start: startedAgo(52), minutes: 41 }, mid)
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[2], { status: "in_progress", score: null, answered: 9, start: startedAgo(25), minutes: null }, mid)
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[3], { status: "auto_submitted", score: 16, answered: 14, start: startedAgo(60), minutes: 60 }, mid)
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[4], { status: "in_progress", score: null, answered: 4, start: startedAgo(10), minutes: null }, mid)
  add("exam-ds-mid", "Data Structures — Midterm", CLASS[5], { status: "submitted", score: 28, answered: 20, start: startedAgo(58), minutes: 50 }, mid)

  return attempts
}

/**
 * SAMPLE monitoring events so the proctoring screens have something to show.
 * They are marked isDemo: true — they were NOT produced by a real detector.
 * Real computer-vision events will come from the CV service (Iteration 2).
 */
function monitoringEvents(attempts: ExamAttempt[]): MonitoringEvent[] {
  const events: MonitoringEvent[] = []
  const add = (
    examId: string,
    student: (typeof CLASS)[number],
    eventType: MonitoringEventType,
    minutesIntoExam: number,
    details: string,
    review?: { status: Exclude<ReviewStatus, "pending">; feedback: string },
  ) => {
    const attempt = attempts.find((a) => a.examId === examId && a.studentEmail === student.studentEmail)
    if (!attempt) return
    const info = EVENT_TYPES[eventType]
    const id = `evt-${events.length + 1}`
    const timestamp = new Date(new Date(attempt.startedAt).getTime() + minutesIntoExam * 60_000).toISOString()
    events.push({
      id,
      examId,
      attemptId: attempt.id,
      examTitle: attempt.examTitle,
      ...student,
      eventType,
      source: info.source,
      timestamp,
      severity: info.severity,
      details,
      evidencePath: info.source === "cv_service" ? `evidence/${attempt.id}/${id}.jpg` : null,
      isDemo: true,
      review: review
        ? {
            ...review,
            reviewerName: "Dr. Imran Ali",
            reviewedAt: new Date(new Date(timestamp).getTime() + 26 * 60 * 60_000).toISOString(),
          }
        : { status: "pending", feedback: "", reviewerName: null, reviewedAt: null },
    })
  }

  // Data Structures — Quiz 1 (finished, mostly reviewed already)
  const q1 = "exam-ds-q1"
  add(q1, CLASS[6], "tab_switch", 3, "Left the exam tab for 41 seconds.", {
    status: "confirmed",
    feedback: "Long absence from the tab, matches the other events.",
  })
  add(q1, CLASS[6], "multiple_faces", 5, "Two faces in frame for about 20 seconds.", {
    status: "confirmed",
    feedback: "A second person is clearly visible next to the student. Forwarded to the department.",
  })
  add(q1, CLASS[6], "prohibited_object", 9, "Possible mobile phone in the student's hand.", {
    status: "confirmed",
    feedback: "Phone visible in the snapshot.",
  })
  add(q1, CLASS[7], "gaze_away", 4, "Looked down for about 15 seconds.", {
    status: "dismissed",
    feedback: "Looking at the keyboard. Not suspicious.",
  })
  add(q1, CLASS[7], "face_absent", 8, "No face detected for 9 seconds.", {
    status: "dismissed",
    feedback: "Student adjusted the camera.",
  })
  add(q1, CLASS[1], "tab_switch", 6, "Left the exam tab for 2 seconds.", {
    status: "dismissed",
    feedback: "Very short; likely accidental.",
  })
  add(q1, CLASS[9], "audio_detected", 11, "Speech detected for about 8 seconds.")

  // Data Structures — Midterm (live now, waiting for review)
  const mid = "exam-ds-mid"
  add(mid, CLASS[2], "gaze_away", 5, "Looked to the left for about 12 seconds.")
  add(mid, CLASS[2], "tab_switch", 12, "Left the exam tab for 18 seconds.")
  add(mid, CLASS[2], "multiple_faces", 20, "Two faces in frame for about 10 seconds.")
  add(mid, CLASS[4], "face_absent", 3, "No face detected for 14 seconds.")
  add(mid, CLASS[3], "prohibited_object", 30, "Possible book or notes on the desk.")
  add(mid, CLASS[3], "tab_switch", 41, "Left the exam tab for 6 seconds.")
  add(mid, CLASS[1], "fullscreen_exit", 15, "Left full-screen mode.")

  return events
}

export function createSeedData() {
  const submitted = [...MOCK_ATTEMPTS, ...classAttempts()]
  return {
    exams: [...baseExams(), ...extraExams()],
    joinRequests: joinRequests(),
    submitted,
    events: monitoringEvents(submitted),
  }
}
