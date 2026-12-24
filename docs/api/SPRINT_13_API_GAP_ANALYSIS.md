# Sprint 13 — Learning Management API and Mobile Gap Analysis

**Status:** Implemented; automated backend and mobile checks pass. Manual device QA remains outstanding.

## Existing backend boundary

The existing Laravel schema includes homework, homework submissions, lesson plans and syllabi. Homework, lesson plans and syllabi are class/subject scoped, with no section identifier. Syllabus topics and the completion percentage are supported; completion is calculated from covered topics. Homework and syllabus records have nullable private-file paths. No database migration or new business field was added for this sprint.

The mobile sprint scope in the roadmap is homework list/details and teacher create/edit, lesson-plan list/details, and class/subject syllabus progress. Submission workflows and deleting learning records were not included in that mobile scope.

## Implemented API contract

All staff routes use Sanctum and the existing school-role middleware. The controller derives `school_id` from the authenticated account and applies explicit school constraints to learning records and related classes, subjects, staff and linked student profiles.

| Endpoint | Permission / audience | Behavior |
|---|---|---|
| `GET /api/v1/school/learning/options` | Any of `homework.view`, `lessons.view`, `syllabus.view` | Returns same-school classes, subjects and write capabilities. Teacher options only include class/subject pairs where timetable coverage includes every section. |
| `GET /api/v1/school/homework` | `homework.view` | Paginated homework with class, subject, teacher, due date and staff submission count. Teacher results are limited to the authenticated teacher's records and assigned class/subject pairs. |
| `GET /api/v1/school/homework/{homeworkId}` | `homework.view` | Same-school detail; teacher ownership and assignment are checked. |
| `POST /api/v1/school/homework` | `homework.create` | Creates class/subject homework. Teacher identity is derived from the active linked staff record. Optional attachment is validated for allowed PDF/Word/image types and a 10 MB maximum. |
| `PUT /api/v1/school/homework/{homeworkId}` | `homework.create` | Updates same-school homework; a teacher can update only their own record for an assigned pair. Multipart updates use Laravel method spoofing. |
| `GET /api/v1/school/lesson-plans` | `lessons.view` | Paginated plans; teachers see only their own plans for fully assigned class/subject pairs. |
| `GET /api/v1/school/lesson-plans/{lessonPlanId}` | `lessons.view` | Same-school detail; teacher ownership and assignment are checked. |
| `POST /api/v1/school/lesson-plans` | `lessons.create` | Creates a teacher-owned draft or submission. |
| `PUT /api/v1/school/lesson-plans/{lessonPlanId}` | `lessons.create` | Updates only draft/rejected plans; teacher cannot change the owner. Supports save-as-draft or submit-for-review. |
| `PUT /api/v1/school/lesson-plans/{lessonPlanId}/review` | `lessons.approve` | Approves/rejects submitted plans; reviewer identity and review timestamp are server-set. |
| `GET /api/v1/school/syllabi` and `GET /api/v1/school/syllabi/{syllabusId}` | `syllabus.view` | Same-school syllabus and topic progress; teacher reads are assignment-scoped. |
| `POST /api/v1/school/syllabi` and `PUT /api/v1/school/syllabi/{syllabusId}` | `syllabus.manage` | Creates/updates class and subject syllabus, validates optional PDF (10 MB maximum), and calculates completion from topics on the server. |
| `GET /api/v1/student/learning` | Student role | Returns only the authenticated student's class learning records. |
| `GET /api/v1/parent/learning` | Parent role | Returns learning records only for linked children within the authenticated school. Draft/submitted lesson plans and inactive homework are omitted. |
| `GET /api/v1/files/homework/{homeworkId}` and `GET /api/v1/files/syllabi/{syllabusId}` | Short-lived signed capability URL | Streams private files without returning storage paths or making the files public. URLs expire after ten minutes. |

## Mobile implementation

- Staff Learning screen provides Homework, Lesson Plans and Syllabus tabs, record detail expansion, capability-gated create/edit/review actions, attachment/PDF selection and progress presentation.
- Student and parent portal Learning sections show linked-class homework, approved lesson plans and syllabus progress; file open actions use signed URLs.
- UI states include loading, empty, validation, API errors and retry actions.
- File selection is size-limited on device for usability; server-side MIME and size validation remains authoritative.

## Known limitations and deferred behavior

- **Class-wide model:** Existing learning records have no `section_id`. Teacher mutations are blocked unless timetable assignments cover all sections. Family reads are class-wide within the linked student's school and class.
- **Student submissions:** Although a `homework_submissions` table exists, no native student submission, teacher grading/review or remarks workflow was added in Sprint 13.
- **Deletion:** The mobile API does not expose delete operations for homework, lesson plans or syllabi.
- **Syllabus file replacement:** A newly uploaded file replaces the prior file; there is no standalone remove-file action.
- **Manual QA:** Physical Android/iOS device flows, file opening behavior and web visual QA remain to be verified.

## Verification

- `php artisan test --filter=LearningManagementApiControllerTest`
- `npm run type-check`
- `vendor/bin/pint --test app/Http/Controllers/Api/LearningManagementApiController.php routes/api.php tests/Feature/Api/LearningManagementApiControllerTest.php`
- `php artisan test` — 63 tests and 559 assertions pass.
- `npm run doctor` — all 20 Expo checks pass.
