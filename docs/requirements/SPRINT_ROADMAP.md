# BODHIKA – 12-Sprint Development Roadmap

**Planning assumption:** Approximately one week per sprint. Re-estimate after the system audit; this is not a guaranteed delivery schedule.

| Sprint | Name | Main outcome |
|---|---|---|
| 01 | Existing System Audit | Verified backend, database, API and mobile baseline |
| 02 | Mobile Foundation | Expo architecture, theme and shared components |
| 03 | Authentication & Authorization | Secure login and role-aware access |
| 04 | Role-Based Dashboards | Four role dashboards |
| 05 | Parent & Student Profiles | Profiles and parent-child access |
| 06 | Attendance | Attendance viewing and authorized marking |
| 07 | Fees & Payments | Fee details, verified payments and receipts |
| 08 | Timetable & Homework | Academic schedule and homework workflows |
| 09 | Examinations & Results | Exam schedule, marks and results |
| 10 | Notices & Notifications | Announcements and push notifications |
| 11 | Teacher & Admin Operations | Essential teacher and school-admin workflows |
| 12 | QA & Android Release | Regression, security, builds and release docs |

## Sprint 01 – Existing System Audit and Architecture
**Objective:** Understand both projects before changing code.

Tasks:
- Inspect Laravel version, dependencies, routes, middleware, auth, roles and permissions.
- Inspect models, controllers, services, policies, API resources and migrations.
- Compare migrations with actual database schema where accessible.
- Map actual relationships for schools, users, students, parents, teachers, classes, attendance, fees, payments, timetable, homework, exams, results, notices and notifications where present.
- Inventory existing APIs and identify gaps.
- Inspect Expo SDK, React Native version, router, dependencies and Android setup.

Deliverables:
- `docs/backend-analysis.md`
- `docs/database-analysis.md`
- `docs/api/API_INVENTORY.md`
- `docs/architecture/MOBILE_ARCHITECTURE.md`
- `docs/sprints/SPRINT_01.md`

Acceptance: findings are evidence-based; existing and proposed endpoints are clearly distinguished; no destructive changes.

## Sprint 02 – Mobile Foundation and Design System
Tasks:
- Confirm Expo-compatible dependencies.
- Configure TypeScript and Expo Router.
- Establish feature-based folders.
- Add BODHIKA theme and reusable components.
- Configure Axios, TanStack Query and Zustand.
- Configure environment-specific API URL handling.
- Add navigation shell and route placeholders.

Acceptance: app starts on Android; shared components and navigation work; no secrets committed; TypeScript and Expo Doctor findings reviewed.

## Sprint 03 – Authentication and Authorization
Backend: verify auth mechanism; implement/adapt login, logout, current-user and password recovery where supported; verify token lifecycle, throttling, role and school access.
Mobile: login, forgot password, secure token storage, session restoration, protected routes and logout.
Acceptance: valid/invalid login, token handling and server-side authorization are tested.

## Sprint 04 – Role-Based Dashboards
Backend: reuse or add authorized dashboard summary endpoints.
Mobile: Parent, Student, Teacher and School Admin dashboards with real summary cards and recent activity.
Acceptance: each role receives only permitted data; loading, empty and error states work.

## Sprint 05 – Parent and Student Profiles
Backend: verify profile and parent-child endpoints; add missing authorized read endpoints.
Mobile: parent profile, student profile, child selector where applicable, class and section details.
Acceptance: parent cannot access an unlinked child; student sees only their own permitted record.

## Sprint 06 – Attendance
Backend: reuse current status and attendance rules; implement summary, history and authorized marking as required; validate assignments, dates and duplicate rules.
Mobile: attendance summary/calendar/history and teacher class roster/marking.
Acceptance: unauthorized marking is rejected; duplicate/invalid entries are handled; totals match backend records.

## Sprint 07 – Fees and Payments
Backend: reuse fee calculation, discounts, dues and receipt logic; verify existing payment gateway; implement safe payment initiation and server-side verification.
Mobile: fee summary, dues, payment history, payment initiation where enabled and receipts.
Acceptance: client cannot declare payment success; duplicate attempts are safely handled; existing fee rules remain authoritative.

## Sprint 08 – Timetable and Homework
Backend: inspect timetable and homework relationships; implement authorized endpoints and secure attachment support if available.
Mobile: daily/weekly timetable, homework list/detail, teacher create/edit workflows where permitted.
Acceptance: correct class/teacher scoping and upload validation.

## Sprint 09 – Examinations and Results
Backend: inspect exam, marks, grading and publication rules; reuse existing calculations.
Mobile: exam schedule, subject marks, result summary, report card and authorized marks entry where supported.
Acceptance: results come from backend; mobile does not duplicate grading calculations.

## Sprint 10 – Notices and Notifications
Backend: notice listing/publishing, notification list/read status, device registration and provider integration.
Mobile: notice feed/details, notification center, push permission and notification tap handling.
Acceptance: audience targeting and device token lifecycle are secure; provider failures are handled.

## Sprint 11 – Teacher and School Admin Operations
Backend: verify student/teacher/class management endpoints and permissions.
Mobile: teacher assigned classes and student lists; admin student/teacher overview, class/section, fee and attendance summaries, notice management as approved.
Acceptance: all write operations are authorized; mobile scope avoids unnecessary duplication of web administration.

## Sprint 12 – QA, Optimization and Android Release
Backend: regression tests, authorization review, validation, rate limits, query performance and production HTTPS configuration.
Mobile: physical-device/emulator testing, network failure handling, secure session review, startup/list/image optimization and Android internal-test APK/AAB build.
Deliverables: test report, security checklist, known issues, build instructions, release checklist and iOS readiness notes.
Acceptance: critical journeys pass; no known critical authorization/payment defects; build is reproducible.

## Definition of Done for every sprint
- Scope and acceptance criteria reviewed.
- Existing backend behavior inspected before changes.
- API implementation/reuse documented.
- Backend tests pass for changed behavior.
- Mobile screens use real APIs where in scope.
- Loading, empty and error states work.
- Role and school permissions are tested.
- Affected web workflows pass regression checks.
- Documentation and integration status updated.
- Changes committed to Git.
- Pending work and known defects reported.
- Product owner approves sprint completion.

## Execution control
Start with Sprint 01 only. Do not automatically proceed to Sprint 02. Present findings and a sprint report, then wait for explicit approval.
