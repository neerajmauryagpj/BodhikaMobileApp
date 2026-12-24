# Sprint 07 — Student and Staff API Audit

## Audit scope

Inspected the existing API and web routes, API authentication, role-permission seeder, Student/Staff/Guardian/User/Timetable models, migrations and configured MySQL schema, web list/detail controllers and pages, and current mobile navigation.

## Pre-Sprint 07 API inventory

The current API provides authentication, current-user, dashboard, and Sprint 06 School Setup routes. It has **no mobile list or detail endpoints for Students or Staff**. The parent dashboard returns only a compact summary of linked children; the student dashboard returns a compact summary of the signed-in student's record.

## Existing web behavior and data

| Resource | Model fields/relationships | Web list behavior |
|---|---|---|
| Students | `school_id`, optional `user_id`, `class_id`, optional `section_id` and `guardian_id`, admission/roll numbers, name, gender, date of birth, blood group, religion, nationality, phone, email, address, photo, category, status, admission date, previous school. Belongs to Class, Section, Guardian and StudentDocuments. | Search by first/last name and admission number; filter by class, section and status; 20 records per page. |
| Staff | `school_id`, optional `user_id`, department/designation, employee ID, name, personal/contact fields, photo, joining date, salary type/salary, status and notes. Belongs to Department, Designation and User; also has documents, salary structure and payrolls. | Search by first/last name, employee ID and email; filter by department, designation and status; 20 records per page. |

Configured database schema matches the existing migrations for these records. Student statuses are `active`, `alumni`, `transferred`, `inactive`; Staff statuses are `active`, `resigned`, `terminated`, `on_leave`. No Sprint 07 schema change is indicated.

Teacher assignments are represented by `timetables.teacher_id` referencing `staff.id`, plus class and optional section. Teacher student results must be restricted to those assigned class/section combinations. The `BelongsToSchool` scope exists on both models; API queries must also enforce the authenticated school ID and validate related records in that school.

## Authorization findings

- The API authentication middleware is Sanctum. Its mobile login currently enables Parent, Student, Teacher, School Admin and Principal.
- Existing permission assignments include `students.view` for School Admin, Principal and Teacher. School Admin also has `students.edit`; Principal and Teacher do not.
- `staff.view` is assigned to School Admin and Principal (and Librarian); `staff.edit` is assigned to School Admin. Teacher has no directory-wide Staff permission.
- `payroll.view` is separate from `staff.view`; salary is sensitive and must not be included based only on Staff directory access.
- Existing web resource routes have a broad role middleware and the web controllers do not consistently enforce record-level or field-level permissions. Mobile endpoints must enforce permissions and school/assignment scope server-side rather than inherit the web routes' exposure.

## Implemented Sprint 07 API contract

The directory and lookup endpoints require `auth:sanctum`, use the existing web role group, and perform action-specific permission and scope checks in the controller:

| Method | Path | Authorization and scope |
|---|---|---|
| GET | `/api/v1/school/students` | `students.view`; school-scoped, with Teacher results restricted to assigned class/section records. |
| GET | `/api/v1/school/students/{studentId}` | `students.view`; same school and Teacher assignment scope as the list. |
| POST | `/api/v1/school/students` | `students.create`; derives school context, validates same-school class/section, creates Guardian and Student transactionally; Teacher writes must match an assignment. |
| PUT | `/api/v1/school/students/{studentId}` | `students.edit`; same school and Teacher assignment checks; updates Student and Guardian transactionally. |
| DELETE | `/api/v1/school/students/{studentId}` | `students.delete`; school/assignment-scoped soft delete, matching the existing web workflow. |
| GET | `/api/v1/school/staff` | `staff.view`; records restricted to the authenticated school. |
| GET | `/api/v1/school/staff/{staffId}` | `staff.view`; record restricted to the authenticated school. |
| POST | `/api/v1/school/staff` | `staff.create`; derives school context and validates Department/Designation ownership. |
| PUT | `/api/v1/school/staff/{staffId}` | `staff.edit`; same school scope and relationship validation. |
| DELETE | `/api/v1/school/staff/{staffId}` | `staff.delete`; school-scoped soft delete, matching the existing web workflow. |
| GET | `/api/v1/school/departments` | `staff.view`; paginated, school-scoped form options. |
| GET | `/api/v1/school/designations` | `staff.view`; paginated, school-scoped options, filterable by same-school department. |

List requests reuse the existing web search/filter semantics and support bounded pagination (20 by default, maximum 100):

- Students: `search`, `class_id`, `section_id`, `status`, `page`, `per_page`.
- Staff: `search`, `department_id`, `designation_id`, `status`, `page`, `per_page`.

Search accepts up to 100 characters; status values and school-owned relationship filters are validated. A section must belong to the supplied class, and a designation must belong to the supplied department when both filters are present. Create/update requests use the field rules in the existing Laravel web forms. Guardian payloads accept only the existing name, relation, phone, email, occupation and address fields.

List responses use the existing `data`, `meta`, `links`, and `message` envelope. Detail responses contain explicitly selected fields and same-school relationship summaries; they do not serialize entire Eloquent models.

### Sensitive field policy for the mobile API

- Student list results contain identity and school placement fields only. Personal contact, date of birth, medical/demographic fields, address, and guardian details are returned in detail only when the viewer also has `students.edit`.
- Staff list results contain directory and employment-identification fields only. Personal/contact details and notes require `staff.edit`.
- Salary and salary type are returned in staff details only with the separate `payroll.view` permission; salary writes are prohibited without that permission. The mobile screen renders these fields only when present in the authorized response.
- No document file paths or private document URLs are returned.

No database-schema or document-upload changes were made in Sprint 07. Student and Staff records are soft-deleted, preserving the existing Laravel web behavior. Existing web workflows remain unchanged.

## Mobile audit and boundary

Students and Staff open list and detail screens from the Academic module grid; the Teacher dashboard Students shortcut opens the assignment-scoped student directory. School Admin users have add/edit forms and a confirmation step for remove; server-side permissions remain authoritative. Forms include relationship selectors, server validation messages and mutation loading/error states.

Parent/Student Portal Profile content is still a placeholder; current dashboard summaries are not full profiles. Parent-child profile completeness remains a separate known baseline gap rather than broadening this sprint.

## Sprint 07 implementation status

The read-only implementation and requested Add/Edit/Remove follow-up are implemented:

- Added read, create, update, soft-delete, and form-lookup APIs above, under the same authenticated role middleware group used by `web.php`.
- Added mobile API types, Student/Staff list, detail and form screens, Academic module navigation, and the Teacher Students shortcut.
- Added feature tests for school isolation, permission-filtered fields, relationship validation, CRUD, soft deletes, teacher assignment scope, payroll write protection, search/filter and pagination.
- Full Laravel suite and final mobile checks are listed in `docs/sprints/SPRINT_07.md`.

See `docs/sprints/SPRINT_07.md` for the completion report. Sprint 08 has not started.
