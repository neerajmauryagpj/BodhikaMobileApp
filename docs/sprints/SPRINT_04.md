# Sprint 04 - Role-Based Dashboards

**Status:** Implemented - awaiting owner review
**Date:** 2026-12-24

## Scope

Sprint 04 added the first real role-based dashboard API and connected live summary values to the Expo dashboard shell.

No dashboard writes or unrelated module workflows were implemented.

## Backend implementation

- Added `GET /api/v1/dashboard`.
- Protected the route with Sanctum authentication.
- Added role-specific payloads for:
  - parent;
  - student;
  - teacher;
  - school-admin;
  - principal (school-admin payload).
- Derives school context from the authenticated user.
- Rejects accounts with no school context.
- Rejects roles outside the mobile dashboard scope.
- Reuses existing attendance, fee, homework, timetable, student, guardian, staff and announcement relationships.

## Dashboard payload

Every dashboard response contains:

- `role`;
- compact `metrics` with `label` and `value`.

Role-specific data may also include:

- linked parent children;
- linked student profile;
- today's timetable;
- assigned teacher classes;
- teacher/student assignment summaries.

## Mobile implementation

- Added typed `dashboardApi.get()`.
- Added TanStack Query loading and retry state.
- Dashboard summary cards switch from preview placeholders to live values after login.
- Parent/student dashboards show live four-card summary grids.
- Preview mode remains available without an authenticated account.
- Sign-out clears the local SecureStore session and dashboard query state remains non-persistent.

## Live LAN verification

- Student demo login and dashboard succeeded through `192.168.31.192:8000`.
- Live student response included real attendance and today's timetable records.
- Demo parent login returned a valid guardian-linked dashboard payload.
- The current demo database has no parent-linked child record, so the parent summary correctly returns zero linked children.

## Validation

- Sprint 04 dashboard tests: 4 passed, 14 assertions.
- Full Laravel suite: 12 passed, 38 assertions.
- Mobile TypeScript: passed.
- Expo Doctor: 20/20 passed.

## Authorization boundaries

- Parent and student queries verify the authenticated user against guardian/student records and school ID.
- Teacher summaries derive the staff profile from `staff.user_id` and timetable assignments.
- Admin summaries are filtered by `school_id`.
- Super-admin is not exposed by the dashboard endpoint.
- Missing profile links return a safe linked/assigned state rather than cross-school data.

## Known gaps

- "Latest results" remains unavailable until Sprint 09 result publication semantics are implemented.
- Parent fee totals are summary values only; payment/receipt workflows remain deferred to Sprint 07.
- Teacher homework and student-roster write workflows remain deferred to later sprints.
- Dashboard live values require the mobile app to have the API URL configured and the user signed in.

Do not start Sprint 05 until this Sprint 04 result is reviewed and approved.
