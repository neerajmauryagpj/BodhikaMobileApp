# Database Analysis for BODHIKA Mobile

## Source and caveat

This is a migration-based schema inventory, not a report from a connected production database. The repository contains 65 migration files. Confirm the deployed schema and any manual migrations before implementation. No migrations or seeders were modified.

## Core tables and relationships

| Area | Tables | Relevant relationships / mobile use |
|---|---|---|
| Schools and users | `schools`, `users`, `academic_years` | `users.school_id` is nullable; each school has a slug, settings, locale/currency/timezone and status |
| Roles and permissions | `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions` | Spatie RBAC pivots; roles/permissions are configured for guard `web` |
| Academic setup | `classes`, `sections`, `subjects`, `shifts`, `holidays` | Classes belong to a school; sections reference classes; subjects reference classes |
| Students / parents | `guardians`, `students`, `student_documents` | Guardian has optional `user_id`; each student has school, optional `user_id`, class, optional section and guardian |
| Staff | `departments`, `designations`, `staff`, `staff_documents` | Staff has optional `user_id`, department and designation; teacher identity maps through staff |
| Attendance | `attendances` | Polymorphic `attendable_type` / `attendable_id`, date and status; uniqueness across school/date/attendable |
| Timetable | `timetables` | School, class, optional section, subject, optional teacher (`staff`), weekday and time slot |
| Exams/results | `grade_scales`, `exams`, `marks` | Exams reference class; marks reference exam, student and subject |
| Fees | `fee_categories`, `fee_structures`, `fee_payments` | Fee payment references student and fee structure; stores due/paid, discount/fine, status, date, method and receipt |
| Homework/lessons | `homework`, `homework_submissions`, `lesson_plans`, `syllabi`, `online_classes` | Homework references class/subject/optional staff teacher; submissions are unique per homework/student |
| Communication | `announcements`, `messages`, `email_templates`, `school_notifications` | Announcements have audience/class/role fields; notifications are per school/user with channel and read timestamp |
| Other school operations | `books`, `book_issues`, `book_reservations`, inventory/asset tables, `vehicles`, `routes`, `student_route`, hostel tables, HR/payroll tables | Existing domain extensions; not in the first mobile slice |
| Platform/subscriptions | `coupons`, `packages`, `package_modules`, `school_subscriptions`, `school_modules`, `platform_settings` | Super-admin/package administration; separate from initial school-user mobile experiences |
| Framework/audit | `password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `activity_log` | Laravel infrastructure and activity audit storage |

## Important schema details

- `users` stores name, email, optional phone/avatar, status, password, login timestamps, `remember_token`, timestamps, and soft deletes. Its `school_id` is nullable and indexed.
- `students` stores identity/admission fields and has explicit foreign keys to school, optional user, class, optional section and optional guardian. Student records have soft deletes.
- `guardians` stores contact/relationship information and an optional user account. Its child collection is represented by `students.guardian_id`.
- `staff` stores employment fields and optional user linkage; the teacher association in timetable/homework points to `staff`, not directly to `users`.
- Attendance is polymorphic and has no soft-delete column in the migration. Client/API resources should expose a normalized student/staff attendance view rather than leaking PHP morph type strings.
- `fee_payments` stores the accounting record and a method enum, but the inspected migration has no gateway transaction ID, payment intent, provider status, or idempotency key.
- `school_notifications` stores per-user notification rows, including `channel` (`in-app`, `email`, `sms`, `push`) and `read_at`. No device-token table was found.
- Soft deletes are present on many principal entities, but not uniformly on all domain tables. Do not assume every table supports `deleted_at`.
- `schools` is a tenant root, so it has no `school_id`; the shared database also contains global/platform tables.

## Tenant model

Most domain entities carry a `school_id` and many models use `App\Traits\BelongsToSchool`, which applies `App\Scopes\SchoolScope`. The scope skips filtering for `super-admin` and only filters when the current authenticated user has a non-null `school_id`. `users` is not using that trait. The API must derive tenant scope from the authenticated principal and additionally enforce school and relationship ownership for all requested records.

## Data issues to resolve before API contracts

1. `announcements.audience` is an enum of `all`, `class`, and `role`; portal queries also test `students` and `parents`. Such values cannot be stored under the shown migration constraint. Define a compatible audience contract and migrate only after backend approval.
2. Parent and student access depends on optional profile links (`guardians.user_id` and `students.user_id`). Decide how the API reports an unlinked account (e.g. explicit 403/422 contract) rather than returning misleading empty success data.
3. Data is school-specific in several tables, but not every foreign key is a composite `(school_id, id)` constraint. Enforce same-school relationships in server validation/policies; a valid foreign key alone does not establish tenant ownership.
4. Payment methods suggest local options but do not define online payment lifecycle. Keep mobile fee history read-only until payment provider, callback verification, and reconciliation behavior are approved.

## Relevant source files

- `database/migrations/0001_01_01_000000_create_users_table.php`
- `database/migrations/2026_03_31_054528_create_schools_table.php`
- `database/migrations/2026_03_31_071807_create_guardians_table.php`
- `database/migrations/2026_03_31_071808_create_students_table.php`
- `database/migrations/2026_03_31_090001_create_attendances_table.php`
- `database/migrations/2026_03_31_100001_create_timetables_table.php`
- `database/migrations/2026_03_31_110002_create_exams_table.php`
- `database/migrations/2026_03_31_110003_create_marks_table.php`
- `database/migrations/2026_03_31_120003_create_fee_payments_table.php`
- `database/migrations/2026_03_31_180001_create_homework_table.php`
- `database/migrations/2026_03_31_132951_create_announcements_table.php`
- `database/migrations/2026_03_31_132952_create_school_notifications_table.php`
