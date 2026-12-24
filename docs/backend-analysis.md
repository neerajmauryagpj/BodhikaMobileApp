# BODHIKA Mobile - Backend Audit

**Audit date:** 2026-12-24
**Scope:** Sprint 01 only
**No source files or database data were changed.**

## Executive result

The Laravel backend is a working Inertia + React monolith, not a mobile API backend.

- Laravel 13 is declared in `composer.json`.
- PHP 8.3 is required.
- 273 web routes are registered.
- Zero routes begin with `/api/`.
- Authentication is a session-based `web` guard.
- Sanctum, Passport and HasApiTokens are absent.
- Student and parent portal data exists only as Inertia page responses.
- The React Native app has an API client shape and SecureStore adapter, but login is not connected.

## Evidence

| Area | Verified result |
|---|---|
| Backend framework | Laravel `^13.0`, PHP `^8.3` |
| Route bootstrap | `routes/web.php`, `routes/console.php`, `/up`; no `routes/api.php` |
| Registered routes | 273; 0 under `api/` |
| Authentication guard | `web` session guard only |
| Login | `Auth::attempt()`, session regenerate, `last_login_at` update |
| Logout | Session invalidation and CSRF token regeneration |
| API packages | No Sanctum or Passport dependency |
| Mobile API resources | None identified |
| Authorization | Spatie Permission; role middleware plus school scopes |
| Existing portal reads | Student and parent controllers return Inertia pages |

## Route and controller baseline

### Existing web authentication

- `POST /login` validates email/password and creates a web session.
- `POST /logout` invalidates that session.
- Password reset configuration exists for a web password-broker flow, but no mobile reset endpoints or controllers were found.

The mobile app must not call `/login` as a native bearer-token API. A native `/api/v1/auth/login` contract is required.

### Student portal

The student routes are:

- `/school/student/dashboard`
- `/school/student/timetable`
- `/school/student/attendance`
- `/school/student/results`
- `/school/student/homework`
- `/school/student/fees`
- `/school/student/announcements`

`StudentPortalController` resolves `Student` through:

- authenticated user ID;
- authenticated user's `school_id`;
- `students.user_id`.

Read behavior is implemented for attendance, timetable, homework, marks, fees and announcements. It is not a reusable JSON API contract.

### Parent portal

The parent routes are:

- `/school/parent/dashboard`
- `/school/parent/attendance`
- `/school/parent/results`
- `/school/parent/fees`
- `/school/parent/announcements`

`ParentPortalController` resolves `Guardian` through the authenticated user and then reads `guardian.students`. This is the correct ownership pattern to reuse for mobile read APIs.

### Teacher and school-admin areas

Existing web routes cover:

- student and staff management;
- class, section and subject setup;
- attendance;
- timetable;
- examinations and marks;
- fees;
- homework and lesson plans;
- notices and communication;
- reports.

These are server-rendered/Inertia workflows. Mobile endpoints must be explicitly designed and authorized; copying web route paths or UI payloads into a native app is not sufficient.

## Roles and permissions

Spatie RBAC is configured for the `web` guard.

| Existing role | Mobile experience | Identity resolution |
|---|---|---|
| `parent` | Parent | `guardians.user_id` -> `users.id`; linked `students.guardian_id` |
| `student` | Student | `students.user_id` -> `users.id` |
| `teacher` | Teacher | `staff.user_id` -> `users.id` |
| `school-admin` | School Admin | `users.school_id`; permissions must be checked |
| `principal` | School Admin mapping decision | `users.school_id`; whether it uses the admin experience is approved by product |
| `super-admin` | Excluded | Cross-school context; do not expose unless separately approved |

Other seeded roles include accountant, librarian, receptionist, driver, warden and store-manager. The mobile app must use the backend role/permission matrix rather than a hard-coded four-role assumption.

## Multi-tenancy audit

Domain models use `App\Traits\BelongsToSchool` and `App\Scopes\SchoolScope`.

Verified behavior:

- authenticated super-admin bypasses the scope;
- authenticated school users receive `school_id` filtering;
- unauthenticated or school_id-less users receive no automatic scope.

This is not sufficient authorization for a native API. Every API action must:

- require authentication;
- derive school context from the authenticated user;
- reject a client-supplied school or owner ID;
- verify linked student/guardian/staff relationships;
- verify cross-model records belong to the same school;
- deny super-admin scope unless the endpoint is intentionally global.

## Reuse and implementation risks

1. Use existing models and portal query rules as the source of truth.
2. Extract shared domain logic into services/policies instead of reimplementing it in React Native.
3. Replace Inertia props with JSON Resources/DTOs.
4. Use `/api/v1` only after a token implementation is approved.
5. Reconcile the announcement enum and portal audience values.
6. Decide whether results require a published status before exposing marks.
7. Do not expose fee write/payment actions until gateway callbacks and reconciliation are approved.

## Mobile baseline

The React Native app currently has:

- Expo SDK 58.1.5;
- React Native 0.88.2;
- React 19.3.0;
- TypeScript 6.0.3;
- Expo Router;
- Axios, TanStack Query, Zustand, React Hook Form and Zod dependencies;
- Expo SecureStore;
- branded preview routes and role dashboards;
- a shared Axios client that attaches `Bearer` tokens;
- no login API call;
- no role guard or session restoration;
- preview-only dashboard content.

`npm run type-check` passed at audit time.

## Sprint 01 blockers

- Native auth strategy is undecided.
- `/api/v1` does not exist.
- API envelope and error contract are not implemented.
- Parent/student profile linking is partial and optional.
- No notification device-token lifecycle exists.
- No verified online-payment lifecycle exists.
- Announcement audience values are inconsistent between portal code and migration.

## Approval gate

Sprint 01 is complete as an audit. No implementation should start for Sprint 02 or later without approval.
