# Sprint 08 — Timetable and Attendance API Gap Analysis

## Audit scope

Reviewed the Sprint 08 roadmap and attendance/timetable module requirements; the Laravel API and web routes; timetable, attendance, student, staff, guardian, class, section and holiday models/migrations; web controllers and portal pages; role permissions; and current mobile navigation/API clients.

## Existing implementation

### API and mobile

- At audit time, `routes/api.php` exposed authentication, dashboard, School Setup and Student/Staff directory routes, but no timetable or attendance endpoints. Sprint 08 added the endpoints listed below.
- At audit time, the mobile app had no timetable or attendance API client/screens. Sprint 08 added typed API integration, timetable views, attendance history/calendar views, and an authorized roster/marking screen.
- Sprint 08 added focused API feature tests for school isolation, linked ownership, teacher assignment scope, permissions, history, holidays and attendance marking.

### Database and model behavior

| Table | Existing fields and constraints relevant to Sprint 08 |
|---|---|
| `timetables` | `school_id`, `class_id`, nullable `section_id`, `subject_id`, nullable `teacher_id`, `day_of_week` (Monday-Sunday), `start_time`, `end_time`, nullable `room` and `notes`. A unique key prevents duplicate class/section/day/start-time slots. There is no academic-year field. |
| `attendances` | `school_id`, nullable `academic_year_id`, `date`, polymorphic `attendable_type`/`attendable_id`, `status`, nullable `remarks`. Status values are `present`, `absent`, `late`, `half_day`; a unique key prevents duplicate records for a school/date/attendable. |
| `holidays` | Existing school-scoped `name` and `date`; no schema changes are indicated. |

`Timetable`, `Attendance`, `Student`, `Staff`, `Guardian`, `SchoolClass`, `Section` and `Holiday` use the `BelongsToSchool` scope. New API queries apply an explicit authenticated school filter rather than relying on the scope alone.

### Existing Laravel web behavior

- School timetable routes support viewing a class/section grid, adding/upserting a slot, deleting a slot, and selecting a teacher schedule. Student Portal timetable data is derived from the signed-in student's linked record. The web timetable is class/section/subject/teacher/time/room data; there is no mobile timetable-edit scope in the Sprint 08 roadmap.
- Student attendance is bulk upserted by class and date. The web accepts `present`, `absent`, `late`, and `half_day`; existing records are editable. Student portal history displays six months. Parent portal history displays three months in the current controller.
- Teacher timetable assignments are stored as `timetables.teacher_id` pointing to `staff.id`; the matching staff record is linked through `staff.user_id`. Student records link through `students.user_id`; parent records link through `guardians.user_id` and `students.guardian_id`.
- The existing web attendance controller does not block marking on a holiday or enforce teacher assignment/school ownership for submitted student IDs. The mobile API must enforce school and assignment boundaries. Holiday dates can be displayed, but the mobile API will not add a new “attendance prohibited on holidays” business rule.
- The web timetable store checks teacher conflicts at an identical day/start time and the database prevents duplicate class slots. It does not implement full interval-overlap or room conflict detection. Sprint 08 mobile will be read-only for timetable schedules and will not introduce a new conflict rule.

### Permissions and roles

| Role | Existing permission / access |
|---|---|
| School Admin | `timetable.view`, `timetable.manage`, `attendance.view`, `attendance.mark` (via wildcard permissions) |
| Principal | `timetable.view`, `attendance.view`, `attendance.report`; no standard `attendance.mark` |
| Teacher | `timetable.view`, `attendance.view`, `attendance.mark` |
| Student | Linked student record only; role-based portal access, no Spatie permissions |
| Parent | Linked children only; role-based portal access, no Spatie permissions |

Web school routes use the established school-role middleware group. Mobile school endpoints use Sanctum plus that role middleware and server-side permission checks. Student and Parent read-only endpoints use their own role middleware and derive ownership from the authenticated account.

## API gaps and implemented Sprint 08 contract

All responses use the existing API envelope (`data` and `message`); errors use Laravel validation/authorization responses. No client-supplied `school_id`, `teacher_id`, `student_id` ownership, or academic-year value is trusted.

| Method | Implemented endpoint | Access and purpose |
|---|---|---|
| GET | `/api/v1/school/timetable` | School Admin/Principal with `timetable.view`; school-scoped weekly periods, same-school class/section/subject/active-teacher options, and `can_manage` capability. |
| POST | `/api/v1/school/timetable` | School-role account granted `timetable.manage` (normally School Admin); create a period or update the matching class/section/day/start-time slot as the web upsert does. |
| PUT | `/api/v1/school/timetable/{periodId}` | School-role account granted `timetable.manage`; update an existing same-school period by ID. |
| DELETE | `/api/v1/school/timetable/{periodId}` | School-role account granted `timetable.manage`; remove an existing same-school period. |
| GET | `/api/v1/school/timetable/teachers` | School Admin/Principal with `timetable.view`; list active same-school teachers and their scheduled-period counts. |
| GET | `/api/v1/school/timetable/teachers/{teacherId}` | School Admin/Principal with `timetable.view`; view a selected active same-school teacher's weekly schedule. |
| GET | `/api/v1/teacher/timetable` | Teacher with `timetable.view`; own schedule derived from the authenticated user's linked Staff record. |
| GET | `/api/v1/student/timetable` | Student role; schedule derived from the authenticated user's linked Student record. |
| GET | `/api/v1/school/attendance` | School Admin/Principal/Teacher with `attendance.view`; returns eligible class/section assignments and, when selected, the dated roster with existing marks. Teacher results are limited to timetable assignments. |
| POST | `/api/v1/school/attendance` | School Admin/Teacher with `attendance.mark`; transactionally upserts a class/date roster using existing status values. Every student must belong to the authenticated school and selected class/section; teachers must be assigned. Principal remains view-only under the existing permission set. |
| GET | `/api/v1/school/attendance/staff` | School-role account with `attendance.view`; same-school active staff, departments and existing status/remarks for a selected date; optional same-school department filter. |
| POST | `/api/v1/school/attendance/staff` | School-role account with `attendance.mark`; transactionally upserts same-school active staff attendance using existing status values. |
| GET | `/api/v1/student/attendance` | Student role; linked student's six-month attendance history and summary. |
| GET | `/api/v1/parent/attendance` | Parent role; only linked children's attendance history, matching the current web portal's three-month window. |

The mobile app consumes holiday dates from the existing `holidays` table to identify holidays in attendance calendars and roster views. Existing attendance status records take precedence if a record exists for a date also listed as a holiday.

## User-requested timetable management extension — gap audit and delivery

The original mobile scope was read-only for timetable schedules. The user has now requested the same period create/update/delete actions available in the Laravel web timetable builder, plus a teacher list and selected-teacher schedule view. The existing web implementation and `timetables` schema were reviewed before adding APIs.

The following mobile API capabilities were missing at this audit point, documented before implementation, and have now been delivered:

| Method | Implemented endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/school/timetable` | Create/upsert a period following the web class/section/day/start-time key. |
| PUT | `/api/v1/school/timetable/{periodId}` | Update an existing school period. |
| DELETE | `/api/v1/school/timetable/{periodId}` | Remove an existing school period. |
| GET | `/api/v1/school/timetable/teachers` | List active same-school teachers for the teacher-schedule selector. |
| GET | `/api/v1/school/timetable/teachers/{teacherId}` | Return the selected teacher's school-scoped weekly schedule. |

These APIs reuse existing class, section, subject, staff, and timetable fields. The existing web rules are `H:i` time inputs, end time after start time, and teacher conflict detection at the same weekday/start time; the database also has a unique class/section/day/start-time key. No interval-overlap or room-conflict rule was introduced. All write operations require the existing `timetable.manage` permission and explicit authenticated-school scoping. No schema change or migration was required.

## User-requested staff attendance extension — gap audit and delivery

The existing Laravel web application has a staff attendance page at `/school/attendance/staff`. It shows active staff for a selected date, supports filtering by department, loads any existing attendance status/remark, and saves daily marks using the existing `present`, `absent`, `late`, and `half_day` values. At the time of this audit, the mobile API exposed only student attendance roster/marking and student/parent attendance history; it had no staff attendance endpoint or mobile staff attendance screen.

That API gap was documented before implementation. To match the existing web workflow without changing its business rules, the mobile addition now exposes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/school/attendance/staff` | Load same-school active staff, departments and existing attendance for a date; optionally filter by a same-school department. |
| POST | `/api/v1/school/attendance/staff` | Transactionally save same-school active staff attendance for a date using existing statuses and remarks. |

The endpoints check `attendance.view` / `attendance.mark` respectively, enforce the existing school-role middleware and explicitly scope records to the authenticated school. No new fields, tables, statuses, or migrations were required. The mobile UI follows the web daily date/department workflow, including marking and saving attendance; it does not invent staff attendance history or biometric behavior.

## Deliberately excluded

- Exam scheduling, room management, iCal export, QR attendance, staff biometric import, and notification delivery are not in the Sprint 08 mobile roadmap scope.
- No new tables, columns, enum values, or changes to existing web workflows are planned.
- Parent timetable remains out of scope: the existing web Parent portal has no timetable endpoint, and the Sprint 08 mobile roadmap specifies Student and Staff schedules.

## Audit outcome

The API gaps and contracts were documented before implementation. Backend endpoints use existing fields and behaviors; no database migration was required. The mobile app now has role-routed timetable views, school-admin create/update/delete actions, the teacher-schedule selector and weekly view, date/department-filtered staff attendance with permission-gated marking, bottom-sheet selectors, reusable AM/PM time pickers, and student/parent attendance history and student roster marking. Principal remains view-only for timetable and attendance marking unless the API grants the relevant permission. Sprint 09 has not started.
