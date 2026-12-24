# Sprint 06 — School Setup API Audit and Gap Analysis

## Audit scope

Reviewed the Laravel migrations, Eloquent models, school-admin controllers, web routes, role/permission seeder, and existing mobile API routes for Classes, Sections, Subjects, Shifts, and Holidays.

## Existing API inventory at audit start

`routes/api.php` currently exposes only:

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Mobile sign-in |
| POST | `/api/v1/auth/forgot-password` | Password reset request |
| POST | `/api/v1/auth/reset-password` | Password reset |
| GET | `/api/v1/me` | Authenticated user |
| POST | `/api/v1/auth/logout` | Revoke current token |
| GET | `/api/v1/dashboard` | Role-specific dashboard |

There are no mobile API endpoints for the five School Setup modules. The existing `/school/{resource}` routes are authenticated Inertia/web routes, not JSON APIs. Their index routes do not provide the requested record detail endpoints.

## Existing data model and web validation

| Resource | Persisted fields and relationships | Existing web validation |
|---|---|---|
| Classes | `school_id`, `name`, nullable `numeric_name`, `capacity` (default 0), nullable `class_teacher_id`; has Sections and Subjects | `name` required, max 100; `numeric_name` nullable integer >= 1; `capacity` nullable integer >= 0 |
| Sections | `school_id`, `class_id`, `name`, `capacity`; belongs to a Class | `class_id` required, `name` required max 100; `capacity` nullable integer >= 0 |
| Subjects | `school_id`, `class_id`, `name`, nullable `code`, `type`, `full_marks`, `pass_marks`; belongs to a Class | `class_id` required, `name` required max 150; `code` nullable max 20; `type` is `theory` or `practical`; marks nullable integers >= 1 |
| Shifts | `school_id`, `name`, `start_time`, `end_time` | `name` required max 100; times required in `H:i`; end time must be at or after start time |
| Holidays | `school_id`, `name`, `date`, nullable `description`; date cast as a date | `name` required max 150; `date` required and valid; `description` nullable max 300 |

All five models use the `BelongsToSchool` global scope, which filters by the authenticated user's `school_id` (except super-admin). Creation fills `school_id` from the authenticated user. Sections and Subjects reference Classes. The schema has no branch or academic-year columns on these five resources; it also has no `is_active` field, and the Shift schema is not referenced by Timetable.

The current web controllers do not enforce duplicate checks. The migrations have no corresponding uniqueness constraints. A read-only check of the configured database found zero duplicate groups for the proposed keys, including soft-deleted Classes, Sections, Subjects, and Shifts.

## Existing authorization findings

- The API route group uses `auth:sanctum`, but currently has no School Setup route group.
- `RolePermissionSeeder` defines no Classes/Sections/Subjects/Shifts/Holidays-specific permissions.
- `school-admin` has `settings.*`; `principal` does not. Neither role has named School Setup permissions.
- Existing web resource routes are grouped under a broad role middleware that also includes teacher, accountant, and librarian. The five controllers themselves have no authorization checks.
- Therefore, existing web route membership is not sufficient authorization evidence for mobile operations.

## API surface proposed during the audit

No new data fields are proposed. The approved duplicate policy may require a migration adding unique indexes after its soft-delete behavior is clarified. The mobile API needs authenticated JSON endpoints under `/api/v1/school/`:

| Resource | Collection | Detail | Create | Update | Delete |
|---|---|---|---|---|---|
| Classes | GET `/classes` | GET `/classes/{class}` | POST `/classes` | PUT `/classes/{class}` | DELETE `/classes/{class}` |
| Sections | GET `/sections` | GET `/sections/{section}` | POST `/sections` | PUT `/sections/{section}` | DELETE `/sections/{section}` |
| Subjects | GET `/subjects` | GET `/subjects/{subject}` | POST `/subjects` | PUT `/subjects/{subject}` | DELETE `/subjects/{subject}` |
| Shifts | GET `/shifts` | GET `/shifts/{shift}` | POST `/shifts` | PUT `/shifts/{shift}` | DELETE `/shifts/{shift}` |
| Holidays | GET `/holidays` | GET `/holidays/{holiday}` | POST `/holidays` | PUT `/holidays/{holiday}` | DELETE `/holidays/{holiday}` |

Collection responses should use the existing JSON envelope (`data`, `meta`, `links`, `message`) and support bounded pagination and search. Sections and Subjects should support filtering by their existing `class_id` relationship. Request fields should be limited to the existing web-validated fields above; `school_id` is always derived from the authenticated user. Date/academic-year or branch filtering will not be represented as stored fields because the schema has none.

The following mobile operations were identified as needed:

- School Setup landing page linking to the five modules.
- Resource list and detail pages.
- Create/edit forms using only the persisted and web-validated fields.
- Confirmation before a delete attempt; backend rejection when referenced records make deletion unsafe.

## Referential-integrity hazards to address

- Classes are referenced by Sections, Subjects, Students, Timetables, Exams, Fee Structures, Announcements, Homework, Lesson Plans, Syllabi, and Online Classes.
- Sections are referenced by Students and Timetables.
- Subjects are referenced by Timetables, Marks, Homework, Lesson Plans, Syllabi, and Online Classes.
- Foreign keys use cascades or null-on-delete in several places, while Classes, Sections, and Subjects are normally soft-deleted by Eloquent. A soft delete does not trigger those database cascades and can leave active records referring to a hidden parent.
- Shifts have no current foreign-key dependents. Holidays have no current dependent relation and are hard-deleted (their model does not use SoftDeletes).

Any API delete operation must verify dependents server-side and reject unsafe deletions. The existing web destroy workflows also need equivalent protection to avoid a less-safe alternate path.

## Confirmed decisions

1. **Permission policy confirmed:** School Admin may manage the five resources; Principal is read-only; other roles are denied. Sprint 06 must add backend-enforced permissions because the current catalogue has none for School Setup.
2. **Duplicate policy confirmed:** class and shift names are unique per school; section and subject names plus non-empty subject codes are unique per class; holiday dates are unique per school. Database unique constraints/migration are approved.
3. **Soft-delete behavior confirmed:** values remain reserved after soft deletion for Classes, Sections, Subjects, and Shifts. The approved unique indexes therefore apply to all rows, including soft-deleted rows.

## Sprint 06 implementation boundary

No fields, relationships, academic-year rules, branch rules, recurrence behavior, or active/inactive status are inferred from the planning documents. Sprint 06 remains limited to the five listed setup modules; Sprint 07 has not started.

## Delivered Sprint 06 implementation

The API gaps above are now implemented. All routes require Sanctum authentication and are under `/api/v1/school/`:

| Method | Path | Purpose |
|---|---|---|
| GET | `/classes` | Search and paginate classes |
| GET | `/classes/{id}` | Read a class |
| POST | `/classes` | Create a class |
| PUT | `/classes/{id}` | Update a class |
| DELETE | `/classes/{id}` | Delete a class when no protected dependents exist |
| GET, GET by ID, POST, PUT by ID, DELETE by ID | `/sections` | Section list/detail/create/update/delete |
| GET, GET by ID, POST, PUT by ID, DELETE by ID | `/subjects` | Subject list/detail/create/update/delete |
| GET, GET by ID, POST, PUT by ID, DELETE by ID | `/shifts` | Shift list/detail/create/update/delete |
| GET, GET by ID, POST, PUT by ID, DELETE by ID | `/holidays` | Holiday list/detail/create/update/delete |

Collection responses use the existing `data`, `meta`, `links`, and `message` envelope with bounded pagination and search. Sections and Subjects accept the existing `class_id` filter; Holidays accept date-range filters. Inputs are restricted to the existing model and web-validation fields. School ownership always comes from the authenticated user's school context.

The API and existing web controllers now enforce the confirmed policy: School Admin can manage, Principal is read-only, and other roles are denied. Permission records and the approved unique indexes were migrated to the configured local database. Relationship checks reject cross-school Classes; guarded deletes and class moves reject records with protected dependents. Existing web CRUD remains available with the same checks.

The mobile app now has a School Setup dashboard and list, detail, and form routes for all five resources, including search/filtering, role-aware controls, loading/empty/error states, validation feedback, and delete confirmation. The School Setup entry in Admin Modules links to the dashboard.

Automated verification: 24 Laravel tests passed (124 assertions); Vite production build passed; mobile TypeScript check passed; Expo Doctor passed 20/20 checks; targeted Pint check passed. Expo Web visual verification could not proceed: the existing web token-restoration path invokes an unavailable `expo-secure-store` native method, and no Android emulator is installed. No Sprint 07 work has started.
