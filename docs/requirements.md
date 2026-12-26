l
# Automated Exam Proctoring System

## 1. Project Overview

The Automated Exam Proctoring System is a web-based examination platform that allows examiners to create examinations and students to take them online.

The system uses computer vision-based monitoring to identify suspicious activities during examinations and generates reports for examiner review.

## 2. User Roles

### Examiner
- Register and log in.
- Create, edit, and publish examinations.
- Add questions and configure exam duration.
- Review monitoring events and reports.
- Provide feedback on flagged events.

### Student
- Register and log in.
- View available examinations.
- Access authorized examinations.
- Complete identity verification.
- Take and submit examinations.

## 3. Functional Requirements

The system is divided into five main modules:

### Module 1: User Authentication and Management
- FR-01: User registration and login.
- FR-02: Role-based access for students and examiners.
- FR-03: Secure logout.

### Module 2: Examination Management
- FR-04: Create, edit, and publish examinations.
- FR-05: Add questions and configure exam duration and availability.
- FR-06: Allow enrolled students to access authorized examinations.

### Module 3: Identity Verification and Exam Access
- FR-07: Capture student selfie before examination.
- FR-08: Compare selfie with enrolled student photograph.
- FR-09: Permit or restrict examination access according to verification policy.

### Module 4: Computer Vision Monitoring
- FR-10: Detect face absence.
- FR-11: Detect multiple faces.
- FR-12: Detect head or gaze direction.
- FR-13: Detect prohibited objects.
- FR-14: Monitor audio according to implementation rules.
- FR-15: Monitor browser-level activity.
- FR-16: Generate monitoring events when detection rules are triggered.

### Module 5: Violation Management and Reporting
- FR-17: Record events with timestamps and details.
- FR-18: Associate snapshot evidence with events.
- FR-19: Allow authorized examiners to review flagged events.
- FR-20: Allow reviewers to provide feedback.
- FR-21: Generate examination monitoring reports.

## 4. Non-Functional Requirements

The system must address the following quality requirements:

- Performance
- Computer Vision Accuracy
- Security
- Privacy
- Reliability and Availability
- Usability
- Scalability
- Auditability and Data Integrity
- Portability

The detailed requirements are documented in the original Requirement Analysis document.

## 5. Proposed Technology Stack

- Frontend: React, TypeScript, HTML, CSS
- Backend: Node.js and Express.js
- Database: MongoDB
- Database Integration: Mongoose
- Authentication: JWT and bcrypt
- API Testing: Postman
- Version Control: Git and GitHub

## 6. Project Scope

The project will provide online examination management, student identity verification, examination monitoring, violation recording, and examiner review.

Computer vision monitoring will be provided through a separate CV service.

Detected violations will be reviewed by authorized examiners. The system will not make fully automated disciplinary decisions.
