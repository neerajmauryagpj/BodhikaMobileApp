# BODHIKA Mobile API Integration Plan

## Current state

There are no implemented JSON API endpoints in the inspected Laravel repository. `routes/api.php` is absent, `bootstrap/app.php` does not register API routes, and the existing student/parent pages are authenticated web/Inertia routes. All endpoint paths below are proposals, not existing production integrations.

## Phase 0 — agree the contract

Before backend work, approve:

- API version/base path (`/api/v1`) and stable JSON response/error conventions.
- Auth strategy and lifecycle. Recommended design to evaluate: Sanctum personal access tokens for native clients, separate from Sanctum's browser SPA cookie flow; secure token issuance/revocation, device/token naming, expiry policy, and login throttling.
- Role-to-mobile-experience mapping (including whether `principal` uses the school-admin experience; super-admin excluded unless requested).
- Profile-unlinked behavior and parent multi-child selection behavior.
- Announcement audience values, online payment scope, notification delivery scope, pagination/filtering, and localization/time-zone semantics.
- Permission matrix for every teacher/admin write action.

No backend implementation is part of this phase. Obtain explicit approval before adding packages, migrations, routes, or modifying Laravel code.

## Proposed endpoint inventory

These are API requirements to design, not claims that routes currently exist.

### Authentication and account

| Proposed endpoint | Purpose |
|---|---|
| `POST /api/v1/auth/login` | Validate credentials and return an access token plus minimal authenticated-user/role context |
| `GET /api/v1/me` | Return current user, roles, school context, and linked profile summary |
| `POST /api/v1/auth/logout` | Revoke the current personal access token |
| `POST /api/v1/auth/forgot-password` / `POST /api/v1/auth/reset-password` | Email-based recovery, only if approved and supported by deployment |

### Parent and student read experience

| Proposed endpoint | Purpose |
|---|---|
| `GET /api/v1/parent/children` | Return only students linked to the authenticated guardian |
| `GET /api/v1/parent/children/{student}` | Read profile/dashboard context after verifying guardian ownership |
| `GET /api/v1/parent/children/{student}/attendance`, `/fees`, `/results`, `/homework`, `/timetable` | Read-side child data scoped to the authenticated guardian |
| `GET /api/v1/student/profile`, `/dashboard`, `/attendance`, `/fees`, `/results`, `/homework`, `/timetable` | Read-side data for the student linked to the authenticated user |
| `GET /api/v1/notices`, `GET /api/v1/notifications` | Audience-scoped notices and per-user notifications |
| `PATCH /api/v1/notifications/{notification}/read` | Mark only the authenticated user's notification as read |

### Teacher workflows

| Proposed endpoint | Purpose |
|---|---|
| `GET /api/v1/teacher/classes` and `GET /api/v1/teacher/classes/{class}/students` | Resolve classes/rosters assigned to the authenticated staff member |
| `GET` / `PUT /api/v1/teacher/classes/{class}/attendance` | Read and submit attendance with date/class/section validation |
| `POST /api/v1/teacher/homework` and `GET /api/v1/teacher/homework` | Create/list authorized teacher homework |
| `GET` / `PUT /api/v1/teacher/exams/{exam}/marks` | Read or submit marks only for assigned classes and eligible exam states |

### School-admin workflows

| Proposed endpoint | Purpose |
|---|---|
| `GET /api/v1/admin/dashboard` | School-scoped summary |
| `GET /api/v1/admin/students`, `/teachers`, `/fees`, `/attendance/reports` | Paginated school administration reads |
| `POST /api/v1/admin/notices` | Create a notice only with explicit permissions and validated audience |

Admin mobile write scope should be narrowed before implementation; avoid duplicating the full web administration interface by default.

## Contract and security rules

- Return JSON resources/DTOs rather than Eloquent models or Inertia page props. Keep the project's JSON:API-lite envelope only if confirmed as the preferred contract; define consistent validation, authorization, not-found, and throttling error shapes.
- Derive user, school, linked student/guardian/staff profile, and role from authenticated server state. Never trust a client-supplied `school_id`, role, owner ID, or student-to-parent association.
- Use role middleware plus policies/ownership checks for every route. Role-based UI visibility is not authorization.
- Filter every query by the authenticated user's school and linked record. Check related foreign records belong to the same school. Explicitly handle accounts with nullable/missing `school_id` or profile links.
- Keep school APIs separate from cross-school super-admin operations. Do not expose super-admin access from the mobile app unless separately specified.
- Use HTTPS in production; rate-limit credential and data endpoints; do not log bearer tokens or sensitive student/financial payloads.
- Use idempotency and a provider-side verified callback before implementing payment collection. A mobile client must not mark a fee as paid based only on client state.
- For push notifications, define device-token ownership, refresh, unregister, opt-in and delivery failure handling before connecting Expo Notifications.
- Document API with OpenAPI after contracts stabilize; test tenancy, role denial, token revocation, and parent-child ownership.

## Reuse strategy

The student/parent portal controllers already hold read-side queries but return Inertia pages. Once approved, extract or delegate shared business rules into services/queries and use JSON Resources; do not call web routes from the app and do not duplicate calculations in TypeScript. Reuse the existing models, migrations, and permissions where semantics are suitable. Resolve the announcement enum mismatch before exposing audience-specific notices.

## Required approval gate

This plan does not modify Laravel. Backend changes (Sanctum package/config/migrations, API routes/controllers/resources/policies, request validation, notification/payment integrations, and any schema corrections) require the owner's approval before implementation.
