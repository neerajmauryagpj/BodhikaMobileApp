# BODHIKA Mobile API Inventory

**Sprint:** 01 baseline, with implementation inventory updated through Sprint 13
**Status:** Historical audit plus current implementation inventory

The original counts and proposed-endpoint tables below describe the Sprint 01 audit. They are not a current route count or implementation status. Sprint 08–13 API changes are recorded in the current inventory section below and their sprint-specific gap analyses.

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

## Current mobile API implementation (through Sprint 13)

All listed endpoints require Sanctum bearer authentication. School-level endpoints also use the existing school-role middleware and derive the school from the authenticated user.

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/dashboard` | Authenticated school roles; admin response includes six live metrics and student attendance, fee comparison, class distribution, staff attendance, admission conversion and homework completion charts |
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
| GET | `/api/v1/school/leave-types` | `leave.view`; paginated searchable active/inactive leave types |
| POST | `/api/v1/school/leave-types` | `leave.approve`; create a same-school leave type |
| PUT | `/api/v1/school/leave-types/{leaveTypeId}` | `leave.approve`; update a same-school leave type |
| DELETE | `/api/v1/school/leave-types/{leaveTypeId}` | `leave.approve`; delete only when no leave requests reference it |
| GET | `/api/v1/school/leaves` | `leave.view`; same-school requests with owner scoping, filters and pagination |
| POST | `/api/v1/school/leaves` | `leave.apply`; validate ownership, active staff, overlap and annual balance |
| PUT | `/api/v1/school/leaves/{leaveId}/approve` | `leave.approve`; approve/reject with server-authoritative balance validation |
| DELETE | `/api/v1/school/leaves/{leaveId}` | `leave.apply`; pending owner/administrator cancellation via soft delete |
| GET | `/api/v1/school/salary-structures` | `payroll.view`; active same-school staff and salary structures |
| PUT | `/api/v1/school/salary-structures/{staffId}` | `payroll.generate`; server-save salary components |
| GET | `/api/v1/school/payroll` | `payroll.view`; same-school monthly payroll records and aggregate stats |
| GET | `/api/v1/school/payroll/{payrollId}` | `payroll.view`; same-school payroll/payslip detail |
| POST | `/api/v1/school/payroll/generate` | `payroll.generate`; reuse existing backend salary/attendance calculation rules |
| PUT | `/api/v1/school/payroll/{payrollId}/paid` | `payroll.generate`; mark a same-school payroll record paid |

### Sprint 12 — Finance Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/school/fees/classes` | `fees.structure`; same-school class options for fee setup |
| GET | `/api/v1/school/fees/students` | `fees.collect`; safe student options, searchable by name/admission number |
| GET | `/api/v1/school/fees/categories` | `fees.view`; paginated same-school categories with structure counts |
| POST/PUT/DELETE | `/api/v1/school/fees/categories[/{categoryId}]` | `fees.structure`; same-school category CRUD; deletion blocked while fee structures reference it |
| GET | `/api/v1/school/fees/structures` | `fees.view`; paginated same-school structures with class/category filters |
| POST/PUT/DELETE | `/api/v1/school/fees/structures[/{structureId}]` | `fees.structure`; same-school structure CRUD; deletion blocked while payment rows reference it |
| GET | `/api/v1/school/fees/payments` | `fees.view`; paginated same-school payments and aggregate collection/outstanding stats |
| GET | `/api/v1/school/fees/payments/{paymentId}` | `fees.view`; same-school receipt details |
| POST | `/api/v1/school/fees/payments` | `fees.collect`; records staff-received payment, derives due from active same-class fee structure, computes status and uses the existing receipt hook; throttled |
| GET | `/api/v1/student/fees` | Student role; only the authenticated student's school-linked fee ledger |
| GET | `/api/v1/parent/fees` | Parent role; only fee ledgers for students linked to the authenticated guardian |

The Sprint 12 API does not provide checkout, gateway/webhook confirmation, receipt PDF generation or an installment transaction ledger; these are not represented in the existing schema. The mobile UI records staff-received methods only and does not declare online payment success. See [SPRINT_12_API_GAP_ANALYSIS.md](SPRINT_12_API_GAP_ANALYSIS.md).

### Sprint 13 — Learning Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/school/learning/options` | Any school user with a learning view permission; teacher class/subject options include only pairs assigned across the entire class |
| GET | `/api/v1/school/homework` | `homework.view`; school-scoped, teacher-owned and timetable-assignment scoped for teachers |
| GET | `/api/v1/school/homework/{homeworkId}` | `homework.view`; same-school and teacher ownership/assignment checks |
| POST/PUT | `/api/v1/school/homework[/{homeworkId}]` | `homework.create`; validates same-school class/subject/active teacher; optional private attachment (PDF, Word or image, max 10 MB) |
| GET | `/api/v1/school/lesson-plans` | `lessons.view`; teachers see their own plans for fully assigned class/subject pairs |
| GET | `/api/v1/school/lesson-plans/{lessonPlanId}` | `lessons.view`; teacher ownership and timetable assignment enforced |
| POST/PUT | `/api/v1/school/lesson-plans[/{lessonPlanId}]` | `lessons.create`; teacher identity is derived from the active staff account; plans can be saved as draft or submitted |
| PUT | `/api/v1/school/lesson-plans/{lessonPlanId}/review` | `lessons.approve`; only submitted plans can be approved/rejected; reviewer and timestamp are server-set |
| GET | `/api/v1/school/syllabi` | `syllabus.view`; school-scoped; teacher results are limited to assigned class/subject pairs |
| GET | `/api/v1/school/syllabi/{syllabusId}` | `syllabus.view`; same-school; teacher assignment checked |
| POST/PUT | `/api/v1/school/syllabi[/{syllabusId}]` | `syllabus.manage`; validates class/subject ownership, stores optional private PDF (max 10 MB), and calculates progress on the server |
| GET | `/api/v1/student/learning` | Student role; only the authenticated student's active class homework, approved lesson plans and class syllabi |
| GET | `/api/v1/parent/learning` | Parent role; only linked children in the authenticated school; only active homework and approved lesson plans |
| GET | `/api/v1/files/homework/{homeworkId}` | Short-lived signed URL returned only to an authorized learning-record viewer; private file is streamed without exposing its storage path |
| GET | `/api/v1/files/syllabi/{syllabusId}` | Short-lived signed URL returned only to an authorized syllabus viewer; private file is streamed without exposing its storage path |

Learning API permissions are enforced server-side. The existing schema has no section column for homework, lesson plans or syllabi; class-wide teacher writes are therefore allowed only when the teacher's timetable covers every section (or the class has no sections and the assignment is class-wide). Student/parent reads are class-wide within the linked student's authenticated school and class. Mobile homework submission/review workflows and record deletion are not part of this sprint's implemented scope. See [SPRINT_13_API_GAP_ANALYSIS.md](SPRINT_13_API_GAP_ANALYSIS.md).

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
