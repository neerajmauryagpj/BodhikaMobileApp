# Sprint 03 - Authentication and Authorization

**Status:** Implemented - awaiting owner review
**Date:** 2026-12-24

## Scope

Sprint 03 added the native bearer-token authentication foundation on the existing Laravel backend and connected the Expo session flow.

No business dashboards or write workflows were implemented.

## Backend implementation

- Added Laravel Sanctum 4.5.
- Added the Sanctum personal access token migration.
- Added `Laravel\Sanctum\HasApiTokens` to `User`.
- Added versioned API routes under `/api/v1`.
- Added login, current-user, logout, forgot-password and reset-password endpoints.
- Restricted mobile login to `parent`, `student`, `teacher`, `school-admin` and `principal`.
- Rejected inactive accounts and super-admin mobile login.
- Added login/logout rate limiting.
- Used Sanctum ability `mobile:*` for issued tokens.
- Preserved the existing web session login unchanged.

## API contract

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Credential validation and mobile token issuance |
| GET | `/api/v1/me` | Current authenticated user and role context |
| POST | `/api/v1/auth/logout` | Revoke the current personal access token |
| POST | `/api/v1/auth/forgot-password` | Send password reset link |
| POST | `/api/v1/auth/reset-password` | Reset password using a valid Laravel reset token |

The password reset endpoints use the existing Laravel password broker. Their email delivery configuration must be verified on the target environment before production use.

## Mobile implementation

- Added centralized auth API service.
- Login now validates form input, calls the backend and stores the token in Expo SecureStore.
- `/me` restores the session after app startup.
- Invalid or expired tokens are cleared.
- Authenticated role context routes to the matching preview dashboard.
- Principal routes to the school-admin preview.
- Logout API support is available in the auth service and backend.
- Forgot-password screen calls the backend recovery endpoint.
- Preview dashboards expose a sign-out action that revokes where possible and clears local session state.
- 401, 429 and network/API configuration errors receive visible messages.

## Security boundaries

- The bearer token is stored in Expo SecureStore.
- Passwords are not stored locally.
- Mobile role is server-derived and is not a security boundary.
- Every protected endpoint uses `auth:sanctum`.
- School, profile and record authorization remains pending for Sprint 04+ modules.
- Super-admin access is not enabled for mobile login.

## Validation

- 6 focused auth feature tests pass with 21 assertions.
- Laravel route inventory shows all 5 `/api/v1` auth routes.
- Sanctum personal-access-token migration is ran.
- Mobile strict TypeScript check passes.
- Expo Doctor passes 20/20 checks.
- Full Laravel suite found and corrected the root guest-route placeholder test.

## Known limitations

- Password reset email delivery was not deployed or tested against a real mail provider.
- Role dashboards are still previews and do not consume business APIs.
- Parent-child, student, staff and school ownership APIs are not implemented.
- Mobile protected-route shell will become fully real when real role dashboards replace previews in later sprints.
- Physical-device auth testing is pending a reachable staging/production API URL.

## Sprint 03 acceptance

- [x] Existing backend behavior inspected before auth changes.
- [x] Sanctum native bearer authentication implemented.
- [x] Login, `/me`, logout and password recovery contracts added.
- [x] Server-derived role mapping implemented.
- [x] Inactive, invalid and unsupported-role cases tested.
- [x] Mobile token storage and session restoration implemented.
- [x] Loading/error state handling exists.
- [x] Unauthorized/401 handling is present.
- [x] Affected web auth behavior remains intact.
- [ ] Physical Android device end-to-end validation remains pending.

## Local API configuration

- Mobile `.env`: `EXPO_PUBLIC_API_URL=http://192.168.31.192:8000`
- Laravel bind: `php artisan serve --host=0.0.0.0 --port=8000`
- LAN health check: `http://192.168.31.192:8000/up`
- Demo student login verified: `student@genius-sms.test` / `password`
- Restart Expo with `npx expo start --clear` after changing `.env`.

Do not start Sprint 04 until this Sprint 03 result is reviewed and approved.
