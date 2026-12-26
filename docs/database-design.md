
# Database Design

## Database Technology
MongoDB

## Initial Collections

### 1. Users
Stores student and examiner information.

Fields:
- _id
- name
- email
- passwordHash
- role
- createdAt

### 2. Exams
Stores examination information.

Fields:
- _id
- title
- description
- duration
- startTime
- endTime
- createdBy
- status

### 3. Questions
Stores questions belonging to examinations.

Fields:
- _id
- examId
- questionText
- options
- correctAnswer
- marks

### 4. ExamAttempts
Stores student examination sessions and answers.

Fields:
- _id
- studentId
- examId
- startedAt
- submittedAt
- answers
- status

### 5. MonitoringEvents
Stores detected examination monitoring events.

Fields:
- _id
- studentId
- examId
- attemptId
- eventType
- timestamp
- severity
- evidencePath

### 6. Reviews
Stores examiner feedback on monitoring events.

Fields:
- _id
- eventId
- reviewerId
- feedback
- reviewStatus
- reviewedAt
