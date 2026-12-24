# Backend Analysis for BODHIKA Mobile

## Scope and sources

This inspection used the Laravel source, migrations, route definitions, and seeders in this repository. It did not connect to a running database, so the schema below reflects migrations rather than a live deployment. No Laravel files were changed.

Primary files reviewed: `composer.json`, `bootstrap/app.php`, `routes/web.php`, `app/Models/`, `app/Http/Controllers/Auth/LoginController.php`, `app/Http/Controllers/StudentPortalController.php`, `app/Http/Controllers/ParentPortalController.php`, `app/Traits/BelongsToSchool.php`, `app/Scopes/SchoolScope.php`, and relevant migrations and seeders.

## Actual backend baseline

- Composer declares PHP `^8.3`, Laravel `^13.0`, and Inertia Laravel `^3.0`. This differs from the Laravel 11 version in the project brief and the Laravel 11 value in `CLAUDE.md`; use the checked-in Composer manifest as the dependency baseline.
- `bootstrap/app.php` registers `routes/web.php`, console routes, and `/up`. There is no `routes/api.php` in the repository and no API route registration.
- The application is currently Inertia-first. The web routes return Inertia pages or redirects; they are not JSON API endpoints.
- `composer.json` does not require Laravel Sanctum. `User` does not use `HasApiTokens`; the only configured auth guard in `config/auth.php` is the session-based `web` guard. No bearer-token issue, current-user, or token-revocation flow was found.
- `LoginController` authenticates email/password using a web session, regenerates the session, records `last_login_at` and activity, then redirects to a role-specific web dashboard. That is not directly usable as a native mobile bearer-token login.
- No mobile API password-reset endpoints were found. Existing password reset table/configuration does not itself provide a mobile endpoint.
- OpenAPI/Swagger and the API rate limit described in the mobile/PWA requirements are not present in the Composer dependencies or route bootstrap inspected here.

## Existing role model

Roles are Spatie roles using the `web` guard, seeded in `AdminSeeder` and `RolePermissionSeeder`:

| Mobile experience | Existing role(s) | Existing identity link |
|---|---|---|
| Parent | `parent` | `guardians.user_id` links a guardian record to `users.id`; children are students with `guardian_id` |
| Student | `student` | `students.user_id` links a student record to `users.id` |
| Teacher | `teacher` | `staff.user_id` links a staff record to `users.id` |
| School Admin | `school-admin`, `principal` | User account has `school_id`; no separate administrator profile is required by the inspected schema |

Other seeded roles are `super-admin`, `accountant`, `librarian`, `receptionist`, `driver`, `warden`, and `store-manager`. The mobile product's four experiences should not be treated as the complete authorization model: server-side checks must account for the actual role and its permissions. Student and parent roles have no seeded Spatie permissions; current web portal routes gate those experiences by role and resolve the linked student/guardian record.

The web dashboard redirect maps `school-admin` and `principal` to the school reports dashboard, `teacher` to the same reports dashboard, and student/parent to their respective portals. There is no distinct teacher portal dashboard route in the inspected route section.

## Existing web capabilities relevant to mobile

- Student portal: dashboard, timetable, attendance, results, homework, fees, announcements.
- Parent portal: dashboard, attendance, results, fees, announcements. Parent dashboard summarizes linked children.
- School routes include student/staff management, attendance, exams and marks, timetable, fees, homework, communication, and other administrative modules.
- The portal controllers already contain useful read-side business rules and response shaping, but they return Inertia pages. They are not reusable JSON resources or a stable public API contract. Avoid calling the web routes from the native app or scraping their Inertia responses.
- Student and parent fee pages expose fee/payment records and summaries. The inspected schema supports recording payments but does not establish an online payment gateway contract or mobile payment confirmation flow.

## Tenant isolation and authorization concerns

- `BelongsToSchool` installs `SchoolScope` and populates `school_id` during model creation from the authenticated user. Multiple domain models use it.
- The scope bypasses filtering for `super-admin`; it also adds no school filter if there is no authenticated user or if the authenticated user has no `school_id`. A future API must therefore guarantee authenticated context and explicitly enforce school/record ownership, not rely on the scope alone.
- `users.school_id` is nullable and `User` does not use `BelongsToSchool`. Student, guardian, and staff profiles are separately linked to user accounts. Resolve these relationships using the authenticated user and verify the profile belongs to that user's school on every request.
- Parent requests must derive allowed children from the authenticated guardian's `students` relation. Never accept a client-supplied `school_id`, guardian ID, or arbitrary student ID as authorization.
- Existing permissions are seeded with `guard_name = web`. Sanctum/API guard integration will need to be tested against Spatie's guard resolution and existing policy/middleware behavior.

## Potential integration blockers

1. **No native API/auth foundation:** there is no API route file or Sanctum token flow; mobile login cannot be implemented securely against current web session endpoints.
2. **Data audience mismatch:** `announcements.audience` is constrained by migration to `all`, `class`, or `role`, but student/parent portal queries compare it to `students` and `parents`. Role-targeted announcements need to be verified against `target_role`; current mobile semantics should not be inferred until this is reconciled.
3. **Teacher/admin contracts are undefined:** existing web routes and controller responses are not a versioned API, and teacher workflows such as mobile attendance/marks entry need explicitly agreed request validation and permissions.
4. **Notifications are storage, not push delivery:** `school_notifications` has a `push` channel value, but no mobile device-token registration or Expo push delivery API was found.
5. **Payment processing is undefined:** fee records use methods such as `cash`, `card`, `online`, `bkash`, `nagad`, and `rocket`; no mobile checkout, gateway callback, idempotency, or reconciliation contract was found.
6. **Requirements documentation is ahead of implementation:** module 15 describes `/api/v1`, Sanctum, Workbox/PWA, API rate limiting, and Swagger, but those pieces are not represented in the inspected project dependencies/routes.

## Recommendation

Treat the existing Laravel application as the system of record. First approve and design a versioned, JSON-only API plus bearer-token authentication. Reuse existing domain models and business rules through policy-checked services/resources; do not copy business logic into the mobile app or expose database credentials.
