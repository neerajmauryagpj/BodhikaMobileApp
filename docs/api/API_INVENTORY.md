# BODHIKA Mobile API Inventory

**Sprint:** 01 baseline, with later updates through Sprint 10
**Status:** Historical audit plus current implementation inventory

The original counts and proposed-endpoint tables below describe the Sprint 01 audit. They are not a current route count or implementation status. Sprint 08–10 API changes are recorded in the current inventory section below and their sprint-specific gap analyses.

## Summary

| Category | Count/status |
|---|---|
| Laravel registered routes | 273 |
| Registered API routes | 0 |
| Existing session-auth JSON API endpoints | 0 |
| Existing student read routes | 7 Inertia/web routes |
| Existing parent read routes | 5 Inertia/web routes |
| Existing teacher role routes | No dedicated teacher portal routes |
| Existing mobile auth | Not implemented |

## Current mobile API implementation (through Sprint 10)

All listed endpoints require Sanctum bearer authentication. School-level endpoints also use the existing school-role middleware and derive the school from the authenticated user.

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/school/exams` | `exams.view`; teachers see classes assigned through their timetable |
| GET | `/api/v1/school/exams/{examId}` | `exams.view`; teacher details are limited to assigned exams and subjects |
| POST | `/api/v1/school/exams` | `exams.create`; class must belong to the authenticated school |
| PUT | `/api/v1/school/exams/{examId}` | `exams.edit`; same-school exam and class validation |
| DELETE | `/api/v1/school/exams/{examId}` | `exams.delete`; same-school soft delete |
| GET | `/api/v1/school/exams/{examId}/marks` | `exams.view` and `marks.view`; teacher roster/subjects limited to assigned sections/subjects |
| PUT | `/api/v1/school/exams/{examId}/marks` | `exams.view` and `marks.entry`; server validates same-school class, student, subject and assignment |
| GET | `/api/v1/student/results` | Student role; only the authenticated student's published results |
| GET | `/api/v1/parent/results` | Parent role; only linked children in the authenticated school and published results |
| GET | `/api/v1/school/departments` | `staff.view`; paginated same-school list with search, staff/designation counts and write capabilities |
| POST | `/api/v1/school/departments` | `staff.create`; validates existing department fields |
| GET | `/api/v1/school/departments/{departmentId}` | `staff.view`; same-school department detail and counts |
| PUT | `/api/v1/school/departments/{departmentId}` | `staff.edit`; validates and updates same-school department |
| DELETE | `/api/v1/school/departments/{departmentId}` | `staff.delete`; soft-deletes only when no staff/designations depend on it |
| GET | `/api/v1/school/designations` | `staff.view`; paginated same-school list with search, department and staff counts |
| POST | `/api/v1/school/designations` | `staff.create`; validates a nullable same-school active department |
| GET | `/api/v1/school/designations/{designationId}` | `staff.view`; same-school designation detail |
| PUT | `/api/v1/school/designations/{designationId}` | `staff.edit`; validates department ownership and updates same-school designation |
| DELETE | `/api/v1/school/designations/{designationId}` | `staff.delete`; soft-deletes only when no staff depend on it |

The HR organization contract, permission mapping, schema limits and verification status are described in [SPRINT_10_API_GAP_ANALYSIS.md](SPRINT_10_API_GAP_ANALYSIS.md). The exam contract, publication filtering, assignment rules and schema limitations are described in [SPRINT_09_API_GAP_ANALYSIS.md](SPRINT_09_API_GAP_ANALYSIS.md). Sprint 08's current endpoints are documented in [SPRINT_08_API_GAP_ANALYSIS.md](SPRINT_08_API_GAP_ANALYSIS.md).

## Existing web routes relevant to mobile

These routes are Inertia/web routes. They must not be treated as the native API contract.

| Method | Route | Existing middleware | Response |
|---|---|---|---|
| POST | `/login` | guest | Web redirect/session |
| POST | `/logout` | auth | Web redirect/session invalidate |
| GET | `/school/student/dashboard` | auth, role:student | Inertia |
| GET | `/school/student/timetable` | auth, role:student | Inertia |
| GET | `/school/student/attendance` | auth, role:student | Inertia |
| GET | `/school/student/results` | auth, role:student | Inertia |
| GET | `/school/student/homework` | auth, role:student | Inertia |
| GET | `/school/student/fees` | auth, role:student | Inertia |
| GET | `/school/student/announcements` | auth, role:student | Inertia |
| GET | `/school/parent/dashboard` | auth, role:parent | Inertia |
| GET | `/school/parent/attendance` | auth, role:parent | Inertia |
| GET | `/school/parent/results` | auth, role:parent | Inertia |
| GET | `/school/parent/fees` | auth, role:parent | Inertia |
| GET | `/school/parent/announcements` | auth, role:parent | Inertia |

## Existing school administration routes

The following route families exist in the web application and require separate mobile contract decisions:

- `/school/classes`
- `/school/sections`
- `/school/subjects`
- `/school/students`
- `/school/staff`
- `/school/attendance`
- `/school/timetable`
- `/school/exams`
- `/school/fees/*`
- `/school/homework/*`
- `/school/reports/*`
- `/school/communication/*`

No native/mobile ownership or response contract is approved for these routes.

## Proposed endpoint set

All paths below are proposals. Implementation status is **not implemented**.

### Authentication

| Proposed method/path | Status |
|---|---|
| `POST /api/v1/auth/login` | Proposed |
| `GET /api/v1/me` | Proposed |
| `POST /api/v1/auth/logout` | Proposed |
| `POST /api/v1/auth/forgot-password` | Approval required |
| `POST /api/v1/auth/reset-password` | Approval required |

### Read roles

| Proposed method/path | Status |
|---|---|
| `GET /api/v1/parent/children` | Proposed |
| `GET /api/v1/parent/children/{student}` | Proposed |
| `GET /api/v1/parent/children/{student}/{module}` | Proposed |
| `GET /api/v1/student/{profile,dashboard,attendance,timetable,homework,fees,results}` | Proposed |
| `GET /api/v1/teacher/classes` | Proposed |
| `GET /api/v1/teacher/classes/{class}/students` | Proposed |
| `GET /api/v1/notices` | Proposed |
| `GET /api/v1/notifications` | Proposed |

### Writes

| Proposed method/path | Status |
|---|---|
| `PUT /api/v1/teacher/classes/{class}/attendance` | Proposed; rules unresolved |
| `POST /api/v1/teacher/homework` | Proposed; permissions unresolved |
| `PUT /api/v1/teacher/homework/{homework}` | Proposed; permissions unresolved |
| `PUT /api/v1/teacher/exams/{exam}/marks` | Proposed; publication/assignment unresolved |
| `POST /api/v1/admin/notices` | Proposed; scope and permissions unresolved |
| `PATCH /api/v1/notifications/{notification}/read` | Proposed |

## Known API gaps

- authentication package and bearer-token guard;
- API route registration;
- policy/request/resource classes;
- JSON response and error conventions;
- personal access token lifecycle;
- user/profile context response;
- role and permission mapping;
- pagination;
- parent-child authorization;
- teacher assignment authorization;
- result publication filtering;
- notice audience normalization;
- notification device registration;
- payment provider lifecycle;
- OpenAPI documentation;
- API feature tests.

## Security requirements

Every future endpoint must document:

- HTTP method and path;
- authentication guard;
- role and permission requirements;
- tenant derivation;
- parent/student/staff ownership checks;
- request/validation contract;
- response/JSON schema;
- pagination;
- status and error codes;
- side effects/audit behavior;
- mobile screen;
- automated tests.
