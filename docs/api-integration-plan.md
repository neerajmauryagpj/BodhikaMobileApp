# BODHIKA Mobile API Integration Plan

**Sprint:** 01 - Audit
**Status:** Proposed, not implemented
**Authoritative contract:** exists only after approval

## Current state

There are no JSON API routes in the Laravel repository.

- `routes/api.php` does not exist;
- Laravel routing does not register API routes;
- route-list result: 273 total routes, 0 API routes;
- only the `web` authentication guard is configured;
- no Sanctum/Passport package is installed;
- existing student/parent routes return Inertia responses.

The mobile login screen, bearer client and SecureStore adapter are prepared, but login is intentionally not connected.

## Contract status

This document uses proposed `/api/v1` paths for planning only. No proposed path is evidence that an endpoint exists.

Actual implementation must derive names and payloads from approved Laravel routes, Form Requests, Policies, Models and API Resources.

## Required phase before implementation

Approve:

1. `/api/v1` base path and JSON envelope;
2. Sanctum personal-access-token strategy and token lifecycle;
3. role mapping for `principal` and school-admin experiences;
4. parent-child and student/staff profile-link behavior;
5. announcement audience semantics;
6. pagination and filtering conventions;
7. permissions for teacher and admin writes;
8. result publication rules;
9. notification and device-token scope;
10. payment provider and callback/reconciliation scope.

## Proposed authentication contract

| Proposed method/path | Purpose | Status |
|---|---|---|
| `POST /api/v1/auth/login` | Validate credentials and issue a mobile personal access token | Proposed |
| `GET /api/v1/me` | Return user, roles, school and linked profile summary | Proposed |
| `POST /api/v1/auth/logout` | Revoke current token | Proposed |
| `POST /api/v1/auth/forgot-password` | Start password recovery | Proposed only if approved |
| `POST /api/v1/auth/reset-password` | Complete password recovery | Proposed only if approved |

Do not expose passwords or tokens in logs or analytics.

## Proposed read API inventory

### Parent

| Proposed method/path | Business source |
|---|---|
| `GET /api/v1/parent/children` | Authenticated guardian + linked students |
| `GET /api/v1/parent/children/{student}` | Guardian-owned student profile |
| `GET /api/v1/parent/children/{student}/attendance` | Student attendance |
| `GET /api/v1/parent/children/{student}/timetable` | Student class/section timetable |
| `GET /api/v1/parent/children/{student}/homework` | Student class homework |
| `GET /api/v1/parent/children/{student}/fees` | Student fee payments |
| `GET /api/v1/parent/children/{student}/results` | Published student marks/results |

### Student

| Proposed method/path | Business source |
|---|---|
| `GET /api/v1/student/profile` | Authenticated linked student |
| `GET /api/v1/student/dashboard` | Existing student dashboard aggregation |
| `GET /api/v1/student/attendance` | Own attendance |
| `GET /api/v1/student/timetable` | Own class/section timetable |
| `GET /api/v1/student/homework` | Own class homework |
| `GET /api/v1/student/fees` | Own fee payments |
| `GET /api/v1/student/results` | Published own results |

### Shared notices and notifications

| Proposed method/path | Purpose |
|---|---|
| `GET /api/v1/notices` | Audience-targeted notices |
| `GET /api/v1/notifications` | Authenticated user's notification rows |
| `PATCH /api/v1/notifications/{notification}/read` | Mark own notification read |

### Teacher

| Proposed method/path | Purpose |
|---|---|
| `GET /api/v1/teacher/classes` | Authenticated staff assignments |
| `GET /api/v1/teacher/classes/{class}/students` | Authorized roster |
| `GET /api/v1/teacher/classes/{class}/attendance` | Attendance read |
| `PUT /api/v1/teacher/classes/{class}/attendance` | Authorized attendance write |
| `POST /api/v1/teacher/homework` | Authorized homework creation |
| `PUT /api/v1/teacher/homework/{homework}` | Authorized homework update |
| `GET /api/v1/teacher/exams/{exam}/marks` | Eligible mark sheet |
| `PUT /api/v1/teacher/exams/{exam}/marks` | Authorized marks entry/update |

These are proposed, and teacher write scope may change after permission review.

### School admin

| Proposed method/path | Purpose |
|---|---|
| `GET /api/v1/admin/dashboard` | Authorized school summary |
| `GET /api/v1/admin/students` | Paginated school student list |
| `GET /api/v1/admin/teachers` | Paginated school staff list |
| `GET /api/v1/admin/attendance/reports` | Authorized attendance reports |
| `GET /api/v1/admin/fees` | Authorized fee summaries/payments |
| `POST /api/v1/admin/notices` | Authorized notice publication |

## Mandatory API rules

- return JSON Resources/DTOs, not raw Eloquent models or Inertia props;
- use `/api/v1` only after it is approved;
- authenticate every protected route;
- derive school and role from server state;
- reject client-supplied school/role/guardian/student/staff IDs used for authorization;
- verify parent-child, student-account and staff-account links;
- verify all related IDs belong to the authenticated school;
- use explicit validation, 401, 403, 404 and 422 response shapes;
- paginate long collections and return stable metadata;
- use Laravel queries/services for all calculations and business rules;
- return only fields the mobile role is permitted to view;
- never let mobile UI visibility replace server authorization;
- apply rate limiting to login and sensitive endpoints;
- use HTTPS in production.

## Existing business behavior to reuse

| Mobile feature | Existing source |
|---|---|
| Student dashboard/attendance/results/fees | `StudentPortalController` |
| Parent dashboard/attendance/results/fees | `ParentPortalController` |
| Attendance storage/uniqueness | `Attendance` model and migration |
| Timetable | `Timetable` model and web timetable controller |
| Homework | Homework models and web controllers |
| Fee summaries/payment records | Fee models and web fee controllers |
| Marks/results | Mark/Exam models and grading service |
| Notices | Announcement model and web communication controller |
| Notifications | `SchoolNotification` model/storage |

The existing web controllers should be refactored or delegated into shared services/resources, not called from the mobile app.

## Deferred integrations

### Payment

No approved mobile payment implementation exists. Do not expose payment initiation or success marking until:

- a provider is selected;
- server-side verification exists;
- idempotency exists;
- callback signatures are verified;
- refunds and reconciliation are defined;
- financial transactions are tested.

### Push notifications

No device-token table or Expo push delivery integration exists. Before implementation:

- add device ownership/registration lifecycle;
- obtain permission at runtime;
- support token refresh and revoke;
- verify audience targeting;
- handle provider failures.

### Password reset

The backend password reset table exists, but no mobile endpoints or tested email delivery contract exists. Add only after the web/mail flow is approved.

## Sprint 01 acceptance

- [x] Existing backend, routes, authentication and roles audited;
- [x] Migration status and mobile-critical relationships analyzed;
- [x] Existing versus proposed endpoints distinguished;
- [x] No Laravel or mobile API code changed;
- [x] Mobile baseline and integration risks documented;
- [ ] API contract approved.

Until API contract approval is received, Sprint 02 must not start.
