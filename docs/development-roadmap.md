# BODHIKA Mobile Development Roadmap

The roadmap is sequential. It intentionally does not start every module at once. Laravel changes remain approval-gated.

## Phase 0 — discovery and contract approval (current)

- Record verified Laravel version, roles, schema, web portals, API/auth gaps and integration risks.
- Approve role mapping, API envelopes, token lifecycle, permissions, payment scope, notification scope and announcement audience semantics.
- Confirm target production/staging API base URL, HTTPS, supported schools, user account linking and operational ownership.
- **Exit:** owner approves the API contract and any required backend changes.

## Phase 1 — mobile foundation

- Complete Expo Router navigation and providers; configure Axios, TanStack Query, SecureStore, Zustand and Gluestack UI against the chosen Expo SDK.
- Apply BODHIKA brand tokens/logo, typed environment configuration, navigation guards, error/loading/empty components and app build identifiers.
- Add lint/type-check/test scripts and CI checks.
- **Exit:** clean Android/iOS development builds; no secret values in client config; type-check and baseline tests pass.

## Phase 2 — authentication and session

- After backend approval, implement login, forgot/reset password if supported, current-user/role resolution, token persistence/revocation, session restore, logout and expired-session behavior.
- Add server-side role/permission denial tests and account-link failure states.
- **Exit:** bearer-token lifecycle verified end-to-end over HTTPS on Android and iOS.

## Phase 3 — parent/student read-only MVP

- Implement dashboard, profile, attendance, fee history, timetable, homework, results, notices and in-app notification reads from approved API resources.
- For parents, support only children returned by the authenticated guardian relation; explicitly handle multiple/no linked children.
- **Exit:** read-only flows validated against existing business logic, tenancy and ownership tests; no fabricated data.

## Phase 4 — teacher workflows

- Implement assigned-class roster, attendance marking, homework management and marks entry based on approved permissions, validation and status rules.
- Add confirmation, duplicate-submit protection, server error handling and audit review.
- **Exit:** role/assignment/tenant denial tests cover every write; workflows are accepted by school users.

## Phase 5 — school-admin and operations

- Add narrowly scoped student/teacher administration, fee management, attendance reporting and notices based on approved mobile use cases.
- Keep fee collection read-only until a provider and verified payment lifecycle are approved.
- **Exit:** least-privilege review and representative school UAT.

## Phase 6 — notifications, resilience, release

- Add opt-in Expo push token registration and notification preferences after backend delivery endpoints exist.
- Add conservative offline read caching only for approved data; do not queue writes unless conflict and retry semantics are designed.
- Validate security/privacy, accessibility, performance, localization, production monitoring, crash reporting and store submission requirements.
- **Exit:** release checklist, privacy review, API load/rate-limit review, platform signing and support/rollback plan complete.

## Current approval boundary

Inspection, documentation and the mobile starter architecture are prepared. No Laravel API, Sanctum integration, migration, controller, route, or other backend code has been changed. Wait for explicit approval before beginning any backend implementation.
