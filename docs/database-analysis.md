# BODHIKA Mobile - Database Analysis

**Audit date:** 2026-12-24
**Scope:** Sprint 01 only
**Schema evidence:** live migration status plus migration source. No migration or data operation was performed.

## Executive result

The available database reports all 65 migration files in batch 1 as ran. This confirms migration coverage but is not a substitute for production schema or data verification.

The data model already contains the entities needed for a large part of the requested mobile scope. It also contains gaps and ambiguities that must be resolved before API contracts are frozen.

## Verified migration status

All 65 checked-in migrations reported `[1] Ran`, including:

- users and authentication tables;
- schools and academic setup;
- guardians and students;
- staff;
- attendance;
- timetable;
- exams and marks;
- fee structures and payments;
- homework and submissions;
- announcements and notifications;
- library, inventory, transport, hostel and related modules.

No live row counts or production-only manual schema changes were inspected.

## Core relationship map

| Domain | Key tables | Main relationships |
|---|---|---|
| Tenant | `schools` | Tenant root; related entities carry `school_id` |
| Users | `users` | Optional `school_id`; Spatie roles; soft deletes |
| Academic setup | `classes`, `sections`, `subjects`, `shifts`, `academic_years`, `holidays` | School-scoped academic structure |
| Students | `students`, `student_documents`, `guardians` | Student has optional user, class, section and guardian |
| Staff | `staff`, `departments`, `designations`, `staff_documents` | Staff has optional user account |
| Attendance | `attendances` | Polymorphic student/staff target; unique per tenant/date/target |
| Timetable | `timetables` | Class, section, subject and staff teacher |
| Examinations | `exams`, `grade_scales`, `marks` | Exam, student and subject relationships |
| Fees | `fee_categories`, `fee_structures`, `fee_payments` | Payment belongs to student, structure and school |
| Homework | `homework`, `homework_submissions`, `lesson_plans`, `syllabi`, `online_classes` | Class/section/subject and optional staff teacher |
| Communication | `announcements`, `messages`, `email_templates`, `school_notifications` | School/audience/user communication |
| Operations | Library, inventory, transport, hostel, HR, payroll, admissions | Present but outside initial read scope |
| Platform | Packages, subscriptions, coupons, school modules | Super-admin scope |

## Tenant and ownership model

Most domain models use `BelongsToSchool`, which:

- adds `SchoolScope`;
- sets `school_id` to `auth()->user()->school_id` during creation;
- bypasses tenant filtering for super-admin.

Important exceptions and risks:

- `users` is not tenant-scoped;
- `users.school_id` is nullable;
- parent and student profile links are optional;
- staff-to-user and student-to-user links are optional;
- composite `(school_id, id)` foreign keys are not consistently present;
- soft deletes are present on many but not every domain table.

The API must not rely on global scope alone. It must resolve and verify the authenticated profile before returning any record.

## Mobile-critical relationships

### Parent to student

- `guardians.user_id` is nullable and links a guardian account to `users`.
- `students.guardian_id` links a student to a guardian.
- A user can potentially have multiple linked children through the guardian relation.

Required API behavior:

- no client-supplied guardian or child ID may bypass this link;
- list children only through the authenticated guardian;
- use explicit `linked=false` or `403` behavior for an account without a guardian;
- verify school on every child lookup.

### Student to account

- `students.user_id` is nullable.
- The current student portal resolves the one linked student using user and tenant IDs.

Required API behavior:

- distinguish a valid student with no profile link from an unauthorized student ID;
- verify both `student.school_id` and `student.user_id`;
- never accept a student ID from the client as sufficient ownership.

### Teacher to staff and assignments

- `staff.user_id` is nullable.
- timetable and homework use `staff_id`/teacher IDs according to their migrations/models.
- assigned classes and subjects are not represented by a dedicated simple teacher-assignment table.

Required API behavior:

- resolve teacher through `staff.user_id`;
- verify assignments from timetable/homework/exam relationships;
- define permissions and assignment rules before teacher write APIs.

## High-risk schema areas

### Attendance

`attendances`:

- polymorphic target (`attendable_type`, `attendable_id`);
- status enum: `present`, `absent`, `late`, `half_day`;
- unique tenant/date/morph target;
- no soft-delete column;
- no explicit submission/audit actor column.

The API should expose normalized student attendance, never PHP morph strings.

### Timetable

`timetables` has class, optional section, subject, optional staff teacher, weekday and time fields. The API must validate:

- same-school class/section/subject/teacher;
- section and class compatibility;
- duplicate or overlapping periods;
- teacher authorization.

### Examinations and marks

The database contains exam, mark and grade-scale records. It does not prove which exam states are publishable.

Before exposing results:

- inspect exam status and publication semantics;
- verify no unpublished marks are returned;
- keep grading/calculation in Laravel;
- define correction and re-entry audit behavior.

### Fees and payments

`fee_payments` contains due, paid, discount, fine, status and method fields.

Missing payment lifecycle fields:

- gateway provider;
- provider transaction ID;
- payment intent/order ID;
- idempotency key;
- callback verification status;
- refund fields;
- reconciliation status.

Keep mobile fees read-only until this lifecycle is designed and approved.

### Announcements

The migration enum is `all`, `class`, `role`, with `target_role` and `class_id`. Portal code also compares `students` and `parents`, which are not in the enum.

This must be reconciled as an additive schema/contract decision before role-targeted APIs.

### Notifications

`school_notifications` includes:

- per-user rows;
- channel enum;
- JSON data;
- read timestamp.

No device-token table or Expo/provider integration was found. Additive design is required for push registration and revocation.

## Data change policy

Sprint 01 changes no schema and no data.

Before any later migration:

1. verify deployed MySQL schema and manual changes;
2. add only approved additive columns/tables;
3. document backup and rollback;
4. do not run destructive migrations or data resets;
5. test tenant and relationship constraints;
6. obtain owner approval.
