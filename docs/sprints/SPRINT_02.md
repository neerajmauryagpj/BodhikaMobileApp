# Sprint 02 - Mobile Foundation

**Status:** Implemented - awaiting validation review
**Date:** 2026-12-24

## Scope

Sprint 02 established the Expo foundation and visual shell approved for the mobile app.

No Laravel source, routes, migrations or database records were changed.

No login request, role authorization or school data is connected.

## Implemented

- Confirmed Expo SDK 58, React Native 0.88 and React 19 baseline.
- Kept strict TypeScript configuration and path alias `@/*`.
- Installed the SDK-compatible `expo-font` peer dependency.
- Centralized TanStack Query configuration in `src/core/query/query-client.ts`.
- Kept Axios in a centralized API client with bearer-token attachment.
- Added a response guard that clears the stored token on HTTP 401.
- Added normalized API URL validation for public HTTP/HTTPS environment values.
- Added shared `AppButton` and `AppCard` design-system components.
- Reused the shared button component in login and password-recovery forms.
- Preserved Expo Router preview routes for splash, login, role selection and dashboards.
- Preserved preview-only role dashboards and bottom portal navigation.
- Kept the API, session, dashboard and school data boundaries preview-only.

## Reference design alignment

The supplied showcase was used as the visual reference:

- navy `#082B59` application chrome;
- royal blue `#1263A5` action and link accents;
- saffron orange `#FF8500` for highlights and primary call-to-action contrast;
- light `#F5F7FB` dashboard background;
- compact, rounded, white cards;
- navy role-dashboard header;
- 3-column feature quick-access grid for parent/student experiences;
- role-colored feature accents;
- bottom navigation matching the screenshot hierarchy;
- accessible touch targets and clear preview/account-state messaging.

## Existing preview structure

| Area | Route |
|---|---|
| Splash | `/` |
| Login | `/login` |
| Forgot password | `/forgot-password` |
| Role preview selection | `/dashboard-preview` |
| Parent preview | `/dashboard-preview/parent` |
| Student preview | `/dashboard-preview/student` |
| Teacher preview | `/dashboard-preview/teacher` |
| School-admin preview | `/dashboard-preview/school-admin` |
| Parent/student portal previews | `/portal-preview` |

## Validation

- `npm run type-check`: passed.
- `npm run doctor`: passed, 20/20 Expo checks.
- Expo SDK/React Native dependency compatibility: passed after installing `expo-font`.

## Known boundaries

- Sign-in is still intentionally disabled.
- Forgot-password is still intentionally disabled.
- No protected route/session restoration is implemented.
- Dashboards do not contain live account values.
- SecureStore has no active login/token write lifecycle.
- TanStack Query is configured, but no authenticated endpoints are consumed.
- No production account navigation is implemented.

## Sprint 02 acceptance

- [x] Expo architecture and strict TypeScript are in place.
- [x] Feature-based source structure is retained.
- [x] BODHIKA brand tokens and reusable foundation components exist.
- [x] Axios, TanStack Query and Zustand foundations exist.
- [x] Environment API URL handling is present.
- [x] Navigation shell and route placeholders work.
- [x] No secrets are committed.
- [x] Expo Doctor and TypeScript checks pass.
- [ ] Android physical-device/Emulator visual validation is pending owner testing.

## Sprint 03 entry requirements

Do not begin Sprint 03 until Sprint 02 is reviewed and approved.

Sprint 03 requires a separate backend authentication contract and owner approval.
