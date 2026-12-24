# Sprint 07 — Academic: Students & Staff

## Scope and status

Implemented Student and Staff list, detail, add, edit and remove workflows using existing Laravel fields, validation rules, permissions, and timetable assignments as the source of truth. Remove uses the same soft-delete behavior as the web workflows. No schema changes were made. Sprint 08 has not started.

## Backend changes

**Added**

- `app/Http/Controllers/Api/StudentDirectoryController.php`
- `app/Http/Controllers/Api/StaffDirectoryController.php`
- `tests/Feature/Api/SchoolDirectoryControllerTest.php`

**Modified**

- `routes/api.php` — added directory list/detail/CRUD and form-option routes within the existing authenticated school-role group.

Student and Staff queries and mutations explicitly require the authenticated school. Teacher student results are constrained to class/section combinations from `timetables.teacher_id` assignments; an unlinked teacher or a teacher with no assignments gets no students and cannot create outside an assignment. Detail routes return 404 for records outside the viewer's school or teacher scope. Student and Guardian writes are transactional and accept only existing Guardian fields. Staff Department/Designation option endpoints are school-scoped.

## Mobile changes

**Added**

- `src/core/api/school-directory-api.ts`
- `src/design-system/components/DatePickerField.tsx`
- `src/features/school-directory/SchoolDirectoryListScreen.tsx`
- `src/features/school-directory/SchoolDirectoryDetailScreen.tsx`
- `src/features/school-directory/SchoolDirectoryFormScreen.tsx`
- `src/features/school-directory/SchoolDirectoryPageFrame.tsx`
- `src/features/school-directory/school-directory-error.ts`
- `src/features/school-setup/SchoolSetupClassPicker.tsx`
- `src/features/school-setup/SchoolSetupFormScreen.tsx`
- `src/features/school-setup/SchoolSetupResourceScreen.tsx`
- `app/school-directory/[resource]/index.tsx`
- `app/school-directory/[resource]/[id].tsx`
- `app/school-directory/[resource]/form.tsx`

**Modified**

- `src/features/admin/AdminModulesScreen.tsx` — Students and Staff are routed icon tiles in Academic; remaining Academic modules remain visible.
- `src/features/dashboard/DashboardScreen.tsx` — the Teacher Students shortcut opens the assignment-scoped directory.
- `docs/requirements/UPDATED_SPRINT_ROADMAP.md` — added the shared picker and dropdown interaction convention.

List screens include server-side search, status filters and pagination, with loading, empty, retry and API-error states. School Admin users can add/edit both record types and remove with confirmation. Forms include Student Class/Section and Guardian fields, Staff Department/Designation options, date picker controls, backend validation display and save/error states. Select sheets dismiss on outside tap and use a consistent ChevronDown icon. Other roles retain read-only access according to their API permissions.

## API changes

All routes require Sanctum authentication and the same role middleware group used by `web.php`. Controller authorization also requires the relevant permission and school context.

| Method | Path | Authorization and behavior |
|---|---|---|
| GET | `/api/v1/school/students` | `students.view`; school-scoped, teacher assignment-scoped; search, class/section/status filters and bounded pagination |
| GET | `/api/v1/school/students/{studentId}` | `students.view`; applies the same school and teacher assignment scope |
| POST | `/api/v1/school/students` | `students.create`; validates same-school Class/Section, creates Guardian and Student transactionally |
| PUT | `/api/v1/school/students/{studentId}` | `students.edit`; same school/assignment scope; updates Student and Guardian transactionally |
| DELETE | `/api/v1/school/students/{studentId}` | `students.delete`; soft-deletes the school/assignment-scoped Student |
| GET | `/api/v1/school/staff` | `staff.view`; school-scoped; search, department/designation/status filters and bounded pagination |
| GET | `/api/v1/school/staff/{staffId}` | `staff.view`; school-scoped |
| POST | `/api/v1/school/staff` | `staff.create`; validates same-school Department/Designation |
| PUT | `/api/v1/school/staff/{staffId}` | `staff.edit`; school-scoped, validates Department/Designation |
| DELETE | `/api/v1/school/staff/{staffId}` | `staff.delete`; soft-deletes the school-scoped Staff member |
| GET | `/api/v1/school/departments` | `staff.view`; paginated same-school form options |
| GET | `/api/v1/school/designations` | `staff.view`; paginated same-school options, optionally filtered by Department |

Student personal and guardian fields are returned in details only with `students.edit`. Staff personal fields and notes require `staff.edit`; salary and salary type separately require `payroll.view`. No documents, file paths, or private URLs are returned. Existing Laravel web workflows are unchanged.

The API rejects salary/salary-type writes without `payroll.view`. Tenant IDs are always derived from the authenticated user. Request-supplied `school_id` is not persisted.

## Acceptance and validation

| Check | Result |
|---|---|
| Laravel full test suite | Passed — 32 tests, 225 assertions |
| Sprint 07 directory feature tests | Passed — 7 tests, 92 assertions |
| Mobile TypeScript check | Passed |
| Expo Doctor | Passed — 20/20 |
| Android and Web bundle exports after picker updates | Passed |
| Targeted Laravel Pint check | Passed for new/modified API controllers and tests |
| API route registration and middleware | Verified with `route:list`; CRUD and lookup routes use Sanctum and the existing school-role middleware |
| Visual screenshots | Not captured; Expo Web still has the previously reported SecureStore startup issue, and no Android emulator is available |
| Sprint 08 | Not started |

## Pending baseline issue

Parent/Student Portal Profile remains a placeholder from the prior baseline. Completing those linked-user profile workflows is outside Sprint 07. No schema changes were needed.
