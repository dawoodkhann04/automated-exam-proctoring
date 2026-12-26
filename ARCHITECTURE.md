# Architecture and API

How the system is built and how its parts talk to each other. It follows the
**Architecture Diagram** (three-tier, with the computer-vision module as a
separate subsystem), the Use Case Diagram, the Flow Chart and the Requirement
Analysis document.

## 1. Services and how they communicate

```
 Browser (React frontend)  ──REST/JSON over HTTP──▶  Backend API (Node.js + Express)  ──Mongoose──▶  MongoDB
   Presentation tier          Authorization: Bearer <JWT>      Application tier                         Data tier
                                                                     ▲
                                                                     │ REST/JSON (Iteration 2)
                                                          Computer-vision service (Python, separate)
```

| Service | Folder | Role |
|---|---|---|
| Frontend | `frontend/` | Student and examiner portals (React, TypeScript). Captures webcam/browser activity during an exam ("monitor capture module"). |
| Backend API | `backend/` | All business rules and security. The only part that talks to the database. |
| Database | `docker-compose.yml` | MongoDB 8 in Docker. |
| CV service | `cv-service/` | Developed separately. In Iteration 2 it receives webcam frames and sends detected events to the backend's Monitoring Event Manager. |

The roadmap mentions microservices. The diagrams describe a three-tier system
with the computer-vision module as its own subsystem, so the project uses
**two independent services**: the backend API and the CV service. They
communicate over HTTP/JSON. A CV failure therefore cannot break exams or
corrupt records (NFR-13/14). Splitting the backend further would add
complexity without benefit at this scale.

## 2. Backend layers (matches the Architecture Diagram)

| Diagram box | Code |
|---|---|
| Controller layer / Application Controller | `src/routes/*.routes.ts`, `src/controllers/*.controller.ts` |
| Authentication and authorization manager | `src/services/auth.service.ts`, `src/middleware/auth.ts` |
| Examination manager | `src/services/examiner.service.ts` (exams, questions, schedule, publish) |
| Exam access manager | `examiner.service.ts` (accept/reject) + `student.service.ts` (Exam ID, request to join) |
| Exam session manager | `src/services/student.service.ts`, `src/services/attemptLifecycle.ts` (start, timer, save, submit) |
| Monitoring Event Manager / Review and feedback manager | `src/services/monitoring.service.ts` |
| Report generator | Frontend `ReportsPage` builds reports from the events/attempts APIs |
| Audit Logger | `src/services/audit.service.ts` → `AuditLog` collection |
| Data access layer | `src/models/*.ts` (Mongoose models) |
| Security notes (NFR-07–09) | JWT + bcrypt, role checks on every route, Zod input validation, answer key never sent to students |

## 3. Database collections

| Collection | Purpose | Notes |
|---|---|---|
| `users` | Students and examiners | `passwordHash` (bcrypt), `role`, `tokenVersion` for logout |
| `exams` | Examinations | `code` = unique Exam ID, generated on first publish; status is calculated from the schedule |
| `questions` | MCQs per exam | `correctIndex` is never sent to students |
| `joinrequests` | Student requests to join an exam | One per student per exam; examiner accepts/rejects |
| `examattempts` | A student's sitting of an exam | Server-set `endsAt` (timer), answers, marks stored on submit |
| `monitoringevents` | Suspicious activity | `source`: browser (real) or cv_service (Iteration 2; demo rows are `isDemo: true`) |
| `reviews` | Examiner decision + feedback on an event | Kept separate so events are never edited |
| `auditlogs` | Who did what and when | Join decisions, publish/unpublish, results release, event reviews |

`joinrequests` and `auditlogs` are not in `docs/database-design.md` yet; the
diagrams require them ("exam enrollment" data access and "Audit Logger").

## 4. API endpoints

Every reply has the shape `{ "success": true, "data": … }` or
`{ "success": false, "message": "…", "errors": { field: message } }`.
Routes marked 🔒 need the header `Authorization: Bearer <token>`.

### Authentication (`/api/auth`)
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Create a student or examiner account, returns `{ user, token }` |
| POST | `/login` | Log in, returns `{ user, token }` |
| GET 🔒 | `/me` | Current user |
| PATCH 🔒 | `/me` | Update name / phone |
| POST 🔒 | `/change-password` | Change password (signs out other devices), returns a new token |
| POST 🔒 | `/logout` | Invalidate all tokens of this user |

### Examiner (`/api/examiner`, 🔒 examiners only)
| Method | Path | Description |
|---|---|---|
| GET | `/exams` | My exams with counts |
| POST | `/exams` | Create a draft exam |
| GET / PUT / DELETE | `/exams/:examId` | Read / edit (before it opens) / delete (if never attempted) |
| PUT | `/exams/:examId/schedule` | Set opening and closing time |
| POST | `/exams/:examId/publish` | Publish and generate the Exam ID |
| POST | `/exams/:examId/unpublish` | Back to draft (before it opens) |
| PUT | `/exams/:examId/results-release` | Show/hide results to students |
| POST | `/exams/:examId/questions` | Add an MCQ |
| PUT / DELETE | `/exams/:examId/questions/:questionId` | Edit / delete an MCQ |
| POST | `/exams/:examId/questions/:questionId/move` | Reorder (`direction: -1 or 1`) |
| GET | `/join-requests` | Requests for my exams |
| PATCH | `/join-requests/:requestId` | `decision: approved or rejected` |
| GET | `/attempts` | All attempts on my exams, with marks |
| GET | `/events` | Monitoring events on my exams |
| GET | `/events/:eventId` | One event |
| PUT | `/events/:eventId/review` | `status: confirmed or dismissed`, `feedback` |

### Student (`/api/student`, 🔒 students only)
| Method | Path | Description |
|---|---|---|
| GET | `/exams` | Exams I requested, with access and attempt status |
| GET | `/exams/:examId` | One of them |
| POST | `/join-requests` | Request access with `code` (the Exam ID) |
| POST | `/exams/:examId/attempt` | Start, or resume after a refresh |
| PUT | `/attempts/:attemptId/answers/:questionId` | Auto-save one answer (`optionId` or `null`) |
| PUT | `/attempts/:attemptId/flags/:questionId` | Mark for review |
| POST | `/attempts/:attemptId/submit` | Submit (`auto: true` when the timer ran out) |
| POST | `/attempts/:attemptId/events` | Record a browser event (tab switch, full-screen exit, camera blocked) |
| GET | `/attempts` | My finished attempts (marks hidden until released) |
| GET | `/attempts/:attemptId` | One result |

## 5. Key rules enforced by the server

- Only the owner examiner can see or change an exam; students only see exams they requested.
- Students can start only after the examiner approves their request, and only while the exam is live.
- The timer end (`endsAt`) is set by the server. Saves after time (plus 30 s grace) are refused, and abandoned attempts are auto-submitted.
- One attempt per student per exam; submitting twice is harmless.
- Exams can't be edited once they open, and can't be deleted once attempted.
- Marks are calculated on the server and hidden from students until released.

## 6. Tests

`cd backend && npm test` runs 22 automated API tests (separate test
database). They cover the full Iteration 1 flow: register/login/roles,
create → questions → schedule → publish, join with Exam ID → approve → attempt
→ auto-save → resume → submit → marks, timer enforcement, and monitoring reviews.
