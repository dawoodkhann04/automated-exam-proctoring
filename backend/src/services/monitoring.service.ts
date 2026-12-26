import { Types } from "mongoose";
import { Exam } from "../models/Exam.js";
import { ExamAttempt } from "../models/ExamAttempt.js";
import { MonitoringEvent, type MonitoringEventDocument } from "../models/MonitoringEvent.js";
import { Review } from "../models/Review.js";
import { User, type UserDocument } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { EVENT_SEVERITY, sourceOf, type EventType } from "../utils/monitoringRules.js";
import { audit } from "./audit.service.js";

/**
 * Architecture: "Monitoring Event Manager" + "Review and feedback manager".
 * In Iteration 2 the computer-vision service will also send events here.
 */

/** Stops a broken or malicious page from flooding the database. */
const MAX_EVENTS_PER_ATTEMPT = 300;

/* ------------------------------ student ------------------------------ */

/** The exam page reports a browser event (tab switch, full-screen exit, camera blocked). */
export async function recordBrowserEvent(student: UserDocument, attemptId: string, eventType: EventType, details: string) {
  const attempt = Types.ObjectId.isValid(attemptId)
    ? await ExamAttempt.findOne({ _id: attemptId, studentId: student._id })
    : null;
  if (!attempt) throw new AppError(404, "This attempt could not be found.");
  if (attempt.status !== "in_progress") return; // too late, quietly ignore
  if ((await MonitoringEvent.countDocuments({ attemptId: attempt._id })) >= MAX_EVENTS_PER_ATTEMPT) return;

  await MonitoringEvent.create({
    examId: attempt.examId,
    attemptId: attempt._id,
    studentId: student._id,
    eventType,
    source: sourceOf(eventType),
    severity: EVENT_SEVERITY[eventType],
    details,
  });
}

/* ------------------------------ examiner ----------------------------- */

/** Builds the frontend's MonitoringEvent shape (event + student + exam + review). */
async function toViews(events: MonitoringEventDocument[]) {
  const [exams, students, reviews] = await Promise.all([
    Exam.find({ _id: { $in: events.map((e) => e.examId) } }, { title: 1 }),
    User.find({ _id: { $in: events.map((e) => e.studentId) } }),
    Review.find({ eventId: { $in: events.map((e) => e._id) } }),
  ]);
  const reviewers = await User.find({ _id: { $in: reviews.map((r) => r.reviewerId) } }, { name: 1 });

  return events.map((event) => {
    const student = students.find((s) => s._id.equals(event.studentId));
    const review = reviews.find((r) => r.eventId.equals(event._id));
    return {
      id: event.id as string,
      examId: event.examId.toString(),
      attemptId: event.attemptId.toString(),
      examTitle: exams.find((e) => e._id.equals(event.examId))?.title ?? "Examination",
      studentName: student?.name ?? "Unknown student",
      studentEmail: student?.email ?? "",
      registrationNo: student?.registrationNo ?? "—",
      eventType: event.eventType,
      source: event.source,
      timestamp: event.timestamp.toISOString(),
      severity: event.severity,
      details: event.details,
      evidencePath: event.evidencePath ?? null,
      isDemo: event.isDemo,
      review: review
        ? {
            status: review.reviewStatus,
            feedback: review.feedback,
            reviewerName: reviewers.find((u) => u._id.equals(review.reviewerId))?.name ?? null,
            reviewedAt: review.reviewedAt.toISOString(),
          }
        : { status: "pending", feedback: "", reviewerName: null, reviewedAt: null },
    };
  });
}

async function myExamIds(examiner: UserDocument): Promise<Types.ObjectId[]> {
  return (await Exam.find({ createdBy: examiner._id })).map((e) => e._id);
}

/** All events on my exams, newest first. */
export async function listEvents(examiner: UserDocument) {
  const examIds = await myExamIds(examiner);
  const events = await MonitoringEvent.find({ examId: { $in: examIds } }).sort({ timestamp: -1 });
  return toViews(events);
}

async function requireMyEvent(examiner: UserDocument, eventId: string) {
  const event = Types.ObjectId.isValid(eventId) ? await MonitoringEvent.findById(eventId) : null;
  if (!event || !(await Exam.exists({ _id: event.examId, createdBy: examiner._id }))) {
    throw new AppError(404, "Event not found.");
  }
  return event;
}

export async function getEvent(examiner: UserDocument, eventId: string) {
  const [view] = await toViews([await requireMyEvent(examiner, eventId)]);
  return view;
}

/** Save the examiner's decision and feedback (FR-19, FR-20). Changing it later is allowed and logged. */
export async function reviewEvent(
  examiner: UserDocument,
  eventId: string,
  decision: { status: "confirmed" | "dismissed"; feedback: string },
) {
  const event = await requireMyEvent(examiner, eventId);
  await Review.findOneAndUpdate(
    { eventId: event._id },
    { reviewerId: examiner._id, reviewStatus: decision.status, feedback: decision.feedback, reviewedAt: new Date() },
    { upsert: true },
  );
  await audit(examiner._id, `event.${decision.status}`, { type: "MonitoringEvent", id: event._id }, {
    feedback: decision.feedback,
  });
  const [view] = await toViews([event]);
  return view;
}
