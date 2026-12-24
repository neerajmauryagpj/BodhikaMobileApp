# BODHIKA – Updated Development Roadmap (After Sprint 05)

**Roadmap status:** Sprint 10 – HR Setup & Organization is authorized and in progress. This does not claim that Sprints 01–09 acceptance or Definition of Done has been met.

**Planning note:** Sprint durations are estimates only. Re-estimate after inspecting the existing Laravel application, database, permissions and mobile code. The existing Laravel backend remains the source of truth.

## 1. Completed baseline (Sprint 01–05)

| Sprint | Scope | Expected outcome |
|---|---|---|
| 01 | Existing System Audit | Verified Laravel, database, APIs, authentication and Expo baseline |
| 02 | Mobile Foundation | Expo architecture, navigation, theme and reusable components |
| 03 | Authentication & Authorization | Secure login, session handling and role-aware access |
| 04 | Role-Based Dashboards | Parent, Student, Teacher and School Admin dashboards |
| 05 | Parent & Student Profiles | Parent/student profiles, linked-child selection and class/section details |

Do not mark these sprints complete unless their acceptance criteria and Definition of Done have actually been met.

## 2. Updated module scope

### School Setup
- Classes
- Sections
- Subjects
- Shifts
- Holidays

### Academic
- Students
- Staff
- Timetable
- Attendance
- Examination

### HR Setup
- Department
- Designations
- Leave Requests
- Payroll

### Finance
- Fee Payments
- Fee Structure
- Fee Category

### Learning
- Homework
- Lesson Plans
- Syllabus
- Online Classes

### Admissions
- Inquiries
- Visitors

### Facilities
- Library
- Transport
- Hostel
- Inventory

## 3. Updated sprint plan (Sprint 06 onward)

| Sprint | Name | Modules / main outcome |
|---|---|---|
| 06 | Complete School Setup | Classes, Sections, Subjects, Shifts and Holidays |
| 07 | Academic – Student & Staff | Student directory/profile workflows and staff directory/profile workflows |
| 08 | Academic – Timetable & Attendance | Timetable, attendance summaries/history and authorized attendance marking |
| 09 | Academic – Examinations | Examination setup, schedules, marks/results workflows where supported |
| 10 | HR Setup & Organization | Departments and Designations |
| 11 | HR Operations | Leave Requests and Payroll views/workflows according to permissions |
| 12 | Finance Management | Fee Categories, Fee Structure, Fee Payments, dues and receipts |
| 13 | Learning Management | Homework, Lesson Plans and Syllabus |
| 14 | Online Classes | Online class schedule, joining links and related workflows where supported |
| 15 | Admissions | Inquiries and Visitors |
| 16 | Facilities Management | Library, Transport, Hostel and Inventory |
| 17 | Integration, QA & Android Release | End-to-end regression, security, performance, release build and documentation |

The module sequence is a delivery plan, not a claim that corresponding backend features or APIs already exist. If a module depends on another module's data model or permissions, complete and verify that dependency first.

## 4. Sprint details and acceptance criteria

### Sprint 06 – Complete School Setup

**Objective:** Complete the foundational school configuration modules before expanding academic and operational workflows.

**Backend**
- Inspect existing models, migrations, relationships, controllers, services, policies, roles and routes for classes, sections, subjects, shifts and holidays.
- Reuse existing business rules and endpoints where available.
- Add only missing APIs after documenting the current API contract and obtaining approval for schema changes.
- Enforce school/branch and academic-year boundaries on the server.
- Validate relationships, duplicate names/codes, active/inactive status and delete restrictions.
- Prevent deletion or modification that would orphan students, timetable entries, attendance or other dependent records.

**Mobile**
- School Setup landing screen with module cards.
- Class list, detail, create/edit where permitted.
- Section list and class-to-section relationship.
- Subject list and create/edit where permitted.
- Shift list and create/edit where permitted.
- Holiday calendar/list and create/edit where permitted.
- Search, filters, pagination and confirmation dialogs where applicable.

**Acceptance**
- Only authorized school administrators can perform permitted setup operations.
- A user cannot access or modify another school's setup records.
- Class/section/subject/shift relationships match the backend.
- Holiday dates and duplicates are validated by the backend.
- Existing web workflows continue to work.
- Loading, empty, validation, offline and API-error states are implemented.

### Sprint 07 – Academic: Students & Staff

**Backend:** Verify student and staff records, relationships, school scope, status rules and authorized list/detail endpoints. Reuse existing APIs; add missing authorized read/write operations only as approved.

**Mobile:** Student directory, student details, staff directory and staff details. Add create/edit actions only where the authenticated role has explicit permission.

**Acceptance:** Records are scoped to the authenticated school; sensitive fields are permission-filtered; mobile actions follow the same validation rules as the Laravel web application.

### Sprint 08 – Academic: Timetable & Attendance

**Backend:** Inspect timetable periods, class/section/subject/teacher assignments, attendance statuses, edit windows, holidays, duplicate rules and audit requirements.

**Mobile:** Audit the existing Laravel web application before integrating. Provide daily/weekly timetables, authorized School Admin create/update/delete actions, active-teacher schedule list and selected weekly schedule, attendance summary/calendar/history, teacher class roster and attendance marking where authorized, and the web-parity daily staff attendance roster with date/department filters and authorized marking.

**Acceptance:** Timetable assignments and teacher schedules are school-scoped; only users with `timetable.manage` can change periods; time ordering and the existing teacher/class-slot conflicts are validated; holidays and attendance rules are respected; staff roster and attendance writes are restricted to active staff in the authenticated school; `attendance.view` and `attendance.mark` are enforced; unauthorized marking is rejected; duplicate/invalid entries are handled; totals match backend records.

### Sprint 09 – Academic: Examinations

**Backend:** Inspect examination setup, schedules, subject mapping, marks entry, grading, publication and correction rules. Reuse existing calculations.

**Mobile:** Examination list/schedule; create, edit and delete exams where the authenticated account has permission; exam details; authorized marks entry/review where supported; published result summary and report card.

**Acceptance:** Exam mutations enforce Laravel permissions and school scope; results and grades come from the backend; the mobile app does not calculate or publish results independently; only authorized staff can enter or update marks.

### Sprint 10 – HR Setup & Organization

**Backend:** Reuse the existing department and designation schema, tenant scope and `staff.view/create/edit/delete` permissions. Provide paginated lists, details and authorized CRUD. Validate designation-to-department ownership and prevent deletion while active staff or designations still reference a record.

**Mobile:** Department and designation lists/details; create/edit/delete controls follow capabilities returned by the API. Preserve the existing department/designation lookup response shape for staff forms.

**Known schema boundary:** Departments do not have a head-of-department field in the existing migration/model. Sprint 10 does not add one.

**Acceptance:** Department/designation relationships are validated; staff references remain consistent; unauthorized users cannot manage HR setup; existing web and staff-form lookup workflows continue to work.

### Sprint 11 – HR Operations

**Backend:** Inspect leave policies, balances, approval hierarchy, payroll periods, salary components, payslip visibility and sensitive-data permissions.

**Mobile:** add request, leave type , add, edit and delete where the authenticated account has permission; Leave request list, request details, submit/cancel actions where allowed, approval queue for authorized approvers, payroll summary and payslip views for permitted users.

**Acceptance:** Leave balances and approval status are backend-authoritative; payroll data is restricted to explicitly authorized users; no salary or payroll calculation is duplicated in the app.

### Sprint 12 – Finance Management

**Backend:** Reuse fee categories, fee structures, installments, discounts, concessions, fines, dues, payment gateway and receipt logic. Verify payment initiation and server-side verification.

**Mobile:** Fee category/structure views where appropriate, student fee summary, dues, payment history, payment initiation where enabled and receipts.

**Acceptance:** Client cannot declare payment success; duplicate attempts are safely handled; fee rules and receipt numbers remain authoritative in Laravel; financial access is permission-checked.

### Sprint 13 – Learning Management

**Backend:** Inspect homework, lesson plan and syllabus models, class/section/subject/teacher relationships, academic-year scope and attachment rules.

**Mobile:** Homework list/details and teacher create/edit workflows where permitted; lesson plan list/details; syllabus by class/subject with progress or status only if supported by the backend.

**Acceptance:** Content is visible only to the intended class/section/audience; attachment uploads are validated; teacher write access is assignment-scoped.

### Sprint 14 – Online Classes

**Backend:** Verify whether online-class scheduling, meeting-provider integration, attendance and join-link storage already exist. Do not introduce a provider or paid integration without approval.

**Mobile:** Online class schedule, class details, join action for eligible users and teacher scheduling/management only where supported.

**Acceptance:** Meeting links are audience-restricted; expired or unavailable sessions are handled safely; provider credentials are never exposed in the mobile app.

### Sprint 15 – Admissions

**Backend:** Inspect inquiry lifecycle, visitor records, assignment, follow-up, conversion to admission and personal-data access rules.

**Mobile:** Inquiry list/details and authorized create/update/follow-up actions; visitor log/list/details and check-in/check-out workflows only if supported.

**Acceptance:** Inquiry and visitor records are school-scoped; access to personal information is permission-based; conversion does not create duplicate student/admission records.

### Sprint 16 – Facilities Management

**Backend:** Audit each existing module independently: Library, Transport, Hostel and Inventory. Verify models, ownership, allocations, issue/return, routes, fees, stock movement and role permissions before implementation.

**Mobile:** Role-appropriate lists and details for library resources/transactions, transport routes/allocations, hostel rooms/allocations and inventory items/stock. Add operational write actions only when supported and approved.

**Acceptance:** Each facility workflow follows backend stock/allocation/availability rules; users see only authorized records; inventory changes and issue/return actions are auditable.

### Sprint 17 – Integration, QA, Optimization & Android Release

**Backend**
- Regression tests for all changed endpoints and workflows.
- Authorization, school isolation, validation, rate-limit and audit review.
- Query performance and production HTTPS configuration.
- Payment and sensitive HR data security review.

**Mobile**
- End-to-end testing across Parent, Student, Teacher and School Admin roles.
- Physical-device and emulator testing.
- Network failure, expired session, empty data and API error handling.
- Secure session review and startup/list/image optimization.
- Android internal-test APK/AAB build and reproducible build instructions.

**Deliverables:** Test report, security checklist, known issues, build instructions, release checklist and iOS readiness notes.

**Acceptance:** Critical journeys pass; no known critical authorization, payment or sensitive-data defects; Android build is reproducible.

## 5. Role and access boundaries

- **Parent:** Own account and only children linked to that parent; no school-wide administration.
- **Student:** Own permitted profile, academic records and assigned learning content.
- **Teacher:** Own profile and assigned classes/subjects; attendance, homework, lesson plans and marks actions only within authorized assignments.
- **School Admin:** School-scoped operational modules only according to explicit Laravel permissions.
- **HR/Finance/Admissions/Facilities roles:** If separate roles exist in Laravel, map them from verified backend permissions. Do not assume every School Admin can view payroll, personal visitor data or financial details.

The backend must enforce all access rules. Hiding a button or screen in React Native is not authorization.

## 6. Definition of Done for every sprint

- Scope and acceptance criteria reviewed.
- Existing backend behavior inspected before changes.
- Existing APIs reused where suitable; API gaps documented.
- Request/response contracts and permissions documented.
- Backend tests pass for changed behavior.
- Mobile screens use real APIs where in scope.
- Loading, empty, validation, offline and error states work.
- Use date/time picker controls instead of free-text entry; render select options in bottom sheets with a recognizable dropdown icon and outside-tap dismissal.
- Role, record ownership and school isolation are tested.
- Affected Laravel web workflows pass regression checks.
- Documentation and integration status updated.
- Changes committed to Git.
- Pending work and known defects reported.
- Product owner approves sprint completion.

## 7. Execution control

1. Confirm prior sprint completion from evidence; do not infer it from this plan.
2. The current authorized scope is **Sprint 10 – HR Setup & Organization**, at the user's explicit direction.
3. Work only on Sprint 10 until its acceptance criteria and Definition of Done are demonstrated.
4. Present the Sprint 10 report, changed files, API inventory, tests, screenshots and known issues.
5. Wait for explicit product-owner approval before starting Sprint 11.
6. Never run destructive database commands such as `migrate:fresh`, drop or truncate on the existing project/database.
7. Do not invent endpoints, database columns, relationships, payment providers or business rules. Verify the Laravel implementation first.
8. Do not break existing web workflows; test affected web functionality after backend changes.
