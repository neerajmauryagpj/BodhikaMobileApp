# Sprint 08 Completion Report — Timetable & Attendance

## Status

Sprint 08 implementation, including user-requested timetable management and staff attendance extensions, is complete. Sprint 09 was explicitly authorized and started by the user on 2026-12-24. This does not imply Sprint 08 has passed its outstanding regression and visual/device acceptance checks.

The mobile screens are API-connected and type-check. Full regression/build checks after the latest staff attendance extension and authenticated visual/device acceptance remain pending; see Verification and acceptance, Screenshots and Pending Items.

## Delivered

### Backend

- Added school-scoped timetable views for School Admin and Principal, Teacher, and Student roles.
- Added attendance roster and batch-marking endpoints using existing attendance statuses and tables.
- Added Student six-month attendance history and Parent linked-child three-month attendance history.
- Added school-scoped timetable period create/upsert, update and delete APIs, plus active-teacher listing and selected-teacher schedule APIs to match the existing Laravel web timetable workflows.
- Added school-scoped staff attendance roster and daily save APIs, matching the web date/department filters, active-staff list, existing statuses and remarks.
- Enforced Sanctum and the existing school-role middleware; the controllers enforce action permissions and derive staff/student/guardian ownership from the authenticated user.
- Restricted teacher rosters and writes to classes/sections assigned through existing timetable records.
- Validated school, class, section, subject, active-teacher, slot uniqueness/conflict, time ordering, active-student, duplicate-student, date, and attendance-status boundaries. No schema changes or migrations were needed.
- Preserved the existing behavior that attendance may be recorded on a listed holiday; holidays are displayed, not treated as a new prohibition.

### Mobile

- Added `/timetable` for Teacher, School Admin, and Principal schedules, with daily/weekly views and class/section filters for school staff.
- Added authorized timetable Add/Edit/Remove controls and forms for users whose API capability includes `timetable.manage`; class and section remain fixed during edit, matching the web builder.
- Added a teacher-schedule selector and weekly schedule view. The timetable form and School Setup shift form share a cross-platform time picker with AM/PM display.
- Added `/staff-attendance` with date and department filters, existing staff marks, authorized status/remark editing, quick-mark actions and save feedback. The student attendance screen links to it.
- Integrated Student timetable in the Student portal and Student/Parent attendance history with monthly calendar status, counts, and attendance percentage.
- Added `/school-attendance` with date selection, role-authorized class/section selection, roster status controls, optional remarks, quick mark-all, and save feedback. Principal access is view-only.
- Added loading, empty, unlinked-account, retry/error, success, and read-only states.
- Routed the School Admin Academic tiles, Admin dashboard Attendance action, and Teacher attendance/timetable shortcuts.
- Select controls use dismissible bottom sheets with a dropdown icon; attendance date uses the existing calendar picker.

## API changes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/school/timetable` | School schedule and class/section options |
| POST | `/api/v1/school/timetable` | Create or upsert a period using the existing class/section/day/start-time key |
| PUT | `/api/v1/school/timetable/{periodId}` | Update a same-school period |
| DELETE | `/api/v1/school/timetable/{periodId}` | Delete a same-school period |
| GET | `/api/v1/school/timetable/teachers` | List active same-school teachers and scheduled-period counts |
| GET | `/api/v1/school/timetable/teachers/{teacherId}` | View a selected teacher's school-scoped weekly schedule |
| GET | `/api/v1/teacher/timetable` | Authenticated teacher's assigned periods |
| GET | `/api/v1/student/timetable` | Linked student's schedule |
| GET | `/api/v1/school/attendance` | Eligible classes/sections and selected roster |
| POST | `/api/v1/school/attendance` | Authorized, school-scoped attendance upsert |
| GET | `/api/v1/school/attendance/staff` | Date/department-filtered, same-school active staff roster and existing marks |
| POST | `/api/v1/school/attendance/staff` | Authorized, school-scoped staff attendance upsert |
| GET | `/api/v1/student/attendance` | Linked student's six-month attendance history |
| GET | `/api/v1/parent/attendance` | Linked children's three-month attendance history |

The complete audit and contract are in [SPRINT_08_API_GAP_ANALYSIS.md](../api/SPRINT_08_API_GAP_ANALYSIS.md).

## Modified and added files

### Laravel repository

- `app/Http/Controllers/Api/AttendanceApiController.php`
- `app/Http/Controllers/Api/TimetableApiController.php`
- `routes/api.php`
- `tests/Feature/Api/AcademicScheduleControllerTest.php`

### Mobile repository

- `app/school-attendance.tsx`
- `app/staff-attendance.tsx`
- `app/timetable.tsx`
- `app/timetable-form.tsx`
- `app/teacher-schedules.tsx`
- `src/core/api/academic-api.ts` (Sprint 08 API client, added earlier in this sprint)
- `src/features/academic/AcademicSelectField.tsx`
- `src/features/academic/AttendanceHistoryContent.tsx`
- `src/features/academic/AttendanceRosterScreen.tsx`
- `src/features/academic/StaffAttendanceScreen.tsx`
- `src/features/academic/attendance-statuses.ts`
- `src/features/academic/TimetableContent.tsx`
- `src/features/academic/TimetableFormScreen.tsx`
- `src/features/academic/TimetableScreen.tsx`
- `src/features/academic/TeacherSchedulesScreen.tsx`
- `src/design-system/components/TimePickerField.tsx`
- `src/features/school-setup/SchoolSetupFormScreen.tsx` (refactored to reuse the time picker)
- `src/features/admin/AdminModulesScreen.tsx`
- `src/features/dashboard/DashboardScreen.tsx`
- `src/features/portal/PortalSectionScreen.tsx`
- `docs/api/SPRINT_08_API_GAP_ANALYSIS.md`
- `docs/sprints/SPRINT_08_COMPLETION_REPORT.md`

## Verification and acceptance

| Check | Result |
|---|---|
| Laravel full test suite | Earlier baseline passed: 36 tests, 276 assertions. Not rerun after the timetable/staff attendance extensions. |
| Focused timetable/attendance API tests | Passed after staff attendance: 7 tests, 117 assertions |
| Pint on changed backend files | Passed after staff attendance changes |
| Route/auth integration | Exercised by focused API tests; uses Sanctum, existing school-role middleware, and `attendance.view` / `attendance.mark` |
| `npm run type-check` | Passed after the staff attendance screen and route were added |
| Expo Doctor | Not rerun after the latest mobile changes |
| Expo web export | Not rerun after the latest mobile changes |
| Expo Android JavaScript export | Not rerun after the latest mobile changes |
| Authenticated device/API end-to-end run | Pending |

## Screenshots

No screenshots are attached. A clean local preview was not opened: port 8081 was occupied by an unverified process, and permission to start a separate preview server was declined. That page was not used as evidence for this build.

## Pending items and execution control

- Capture screenshots and complete authenticated API-backed visual checks on the target roles/devices.
- Re-run the full Laravel suite, Expo Doctor, and web/Android exports after the latest mobile/backend extensions.
- No Git commit was created: both repositories contain earlier uncommitted sprint changes, so staging or committing broadly risked including work outside Sprint 08.
- Sprint 08 regression and visual/device acceptance items remain pending; beginning Sprint 09 does not mark Sprint 08 as approved or complete.
