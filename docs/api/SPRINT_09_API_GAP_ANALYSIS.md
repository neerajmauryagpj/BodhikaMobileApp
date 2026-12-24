# Sprint 09 — Examination API Gap Analysis

## Status

**In progress.** Sprint 09 was explicitly authorized by the user on 2026-12-24. This report does not mark earlier sprints complete or accepted.

## Existing backend behavior and data

- `exams` stores a school, class, name, type, start/end dates, status (`draft`, `published`, `completed`) and description.
- `subjects` stores the class-specific full and passing marks.
- `marks` stores student/subject scores, grade, GPA, absent state and remarks. A unique key prevents duplicate exam/student/subject rows.
- `GradingService` is the authoritative grade calculation and is reused for mobile marks entry.
- Existing permissions include `exams.view`, `marks.view`, `marks.entry`, `results.view`, `results.publish`, `results.lock` and `reportcard.generate`. Student and Parent access is role/ownership based.
- Teacher-to-class/subject/section assignments are available from the existing timetable records.
- There are no subject-level examination schedule fields, stored report-card documents, or persisted result-lock/correction state. The API does not invent these fields or rules.
- Existing student and parent web results are separate Inertia routes. The mobile app uses the API contract below instead of the web response.

## Implemented API contract

All responses use the existing `{ data, message }` envelope (paginated lists also include `meta` and `links`). School IDs and ownership are derived from the authenticated account.

| Method | Endpoint | Authorization and behavior |
|---|---|---|
| GET | `/api/v1/school/exams` | Existing school-role middleware plus `exams.view`; optional class, type, status and page-size filters. Returns school/teacher-scope total, draft, published and completed counts independent of list filters. Teacher results and counts are limited to classes with their timetable assignments. |
| GET | `/api/v1/school/exams/{examId}` | `exams.view`; same-school exam details and class subjects, restricted to a teacher's assigned subjects. |
| POST | `/api/v1/school/exams` | `exams.create`; validates existing exam fields and same-school class ownership. |
| PUT | `/api/v1/school/exams/{examId}` | `exams.edit`; same-school validation; rejects changing the class after marks exist. |
| DELETE | `/api/v1/school/exams/{examId}` | `exams.delete`; soft-deletes a same-school exam, preserving its stored marks. |
| GET | `/api/v1/school/exams/{examId}/marks` | `exams.view` + `marks.view`; active same-class students, subjects, sections and existing marks. Teacher results are restricted to timetable-assigned subjects and sections. |
| PUT | `/api/v1/school/exams/{examId}/marks` | `exams.view` + `marks.entry`; validates active same-school students, same-class subjects, teacher assignments, duplicate rows and each subject's full-mark limit. Grades/GPA are calculated server-side with `GradingService`. |
| GET | `/api/v1/student/results` | Student role; derives the student from the authenticated account and returns only exams whose status is `published`. |
| GET | `/api/v1/parent/results` | Parent role; returns only same-school students linked to the authenticated guardian and only `published` exams. |

No schema change or migration was required.

## Mobile work delivered in this increment

- Typed API client for exam lists/details, marks review/entry and student/parent results.
- Examination list shows backend counts for total, draft, published and completed exams.
- Permission-gated exam create, edit and delete actions; dates use the shared calendar picker.
- Examination schedule list for School Admin, Principal and Teacher roles.
- Marks review and authorized entry screen; it uses each subject's configured maximum and reports API validation errors.
- Student and Parent published report-card views with backend-returned marks, grades and summaries.
- School Admin module navigation and Teacher dashboard shortcut to examinations.
- Loading, empty, retry/error, linked-account and read-only states.

## Focused verification

- Exam CRUD authorization, school scoping, validation and class-change protection have focused feature tests; rerun after these CRUD additions is pending.
- `npm run type-check` and Expo web export passed before the CRUD additions; rerun after these changes is pending.
- Route registration and Pint checks for the earlier Sprint 09 endpoints passed; rerun after CRUD additions is pending.

## Remaining acceptance work

- Run the full Laravel regression suite and affected web examination workflow checks.
- Run Expo Doctor and the web/Android exports; complete authenticated device/API visual checks for School Admin, Teacher, Student and Parent accounts.
- Review publication/correction behavior with the product owner before defining any result-lock semantics; no lock state is persisted in the current schema.
- Attach screenshots, record known issues and obtain product-owner acceptance for Sprint 09. Sprint 10 has since been explicitly authorized and started; this does not imply Sprint 09 acceptance.
