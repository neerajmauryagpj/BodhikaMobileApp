# BODHIKA Mobile Architecture

## Goal and scope

One Android/iOS React Native app using Expo, TypeScript, Expo Router, and feature modules. Laravel remains the source of truth. This starter is deliberately API-agnostic: it contains no hard-coded endpoint or mock production payload and does not claim that authentication is working before a Laravel API is approved.

The initial Expo TypeScript project is in the sibling `BodhikaMobileApp` workspace. No Laravel files were changed.
It uses the Expo SDK 58 baseline generated for this workspace and requires Node.js `>=22.13.0`; the machine's system Node is 20, so validation used a temporary Node 22 runtime.

## Architecture

```text
app/                         Expo Router route composition only
  (auth)/                    Login/recovery screens (after API contract)
  (app)/                     Authenticated shell and role-aware tabs
src/
  core/
    api/                     Axios client, envelope/error handling, interceptors
    config/                  Runtime environment validation
    query/                   TanStack Query client and cache policy
    storage/                 Expo SecureStore adapter for tokens only
  features/
    auth/                    Login/session contracts and screens
    parent/                  Parent dashboard and child-scoped views
    student/                 Student profile/learning views
    teacher/                 Class, attendance, homework, marks workflows
    school-admin/             School-scoped admin workflows
    notices/                  Notices and notification preferences
  design-system/
    tokens/                  Brand colors, spacing, radii, typography
    components/              Gluestack-based primitives and app-specific wrappers
  stores/                    Zustand for session/active-child/global UI only
  types/                     Shared client-side domain and navigation types
```

Server data belongs in TanStack Query, not Zustand. Zustand should hold only truly global client state (session display state, selected child, user preferences). Use React Hook Form and Zod for forms after request schemas are agreed. Keep feature modules dependent on typed API services, not directly on raw Axios calls.

## Security and session boundaries

- Store only opaque access tokens in Expo SecureStore; never persist passwords or tokens in AsyncStorage, logs, analytics, or crash messages.
- Attach a bearer token in the shared Axios client only after an approved token contract exists. On `401`, clear token/session state and return to the auth route; surface other failures visibly.
- Configure production API URLs as HTTPS environment values. Expo `EXPO_PUBLIC_*` values are public app configuration, not a place for secrets.
- Treat user role claims as display hints only. Laravel must authorize every resource/action and scope all records by school and profile ownership.
- Do not cache sensitive student or financial data beyond an approved cache lifecycle; clear query caches and local sensitive state on logout/account switch.
- Expo push permissions and device registration are opt-in and should not run before the user consents and a backend registration endpoint exists.

## Design system

Brand tokens:

| Token | Value |
|---|---|
| Navy | `#082B59` |
| Royal blue | `#1263A5` |
| Saffron | `#FF8500` |
| White | `#FFFFFF` |

Use a 4-point spacing scale, consistent rounded cards, accessible contrast, comfortable touch targets (minimum 44 logical points), and role-specific navigation on a shared visual foundation. The starter includes the supplied BODHIKA primary logo and app icon copied into mobile assets. Gluestack UI should provide the reusable component primitives; token values remain the source of truth for theme customization.

## Initial implementation boundary

Created now: Expo TypeScript baseline, app identity/branding, reusable color tokens, typed API configuration/client and token-storage adapters, and a branded foundation screen that clearly indicates the backend API is not yet configured.

Not implemented now: login calls, role dashboards, business endpoints, fabricated data, push registration, fee collection, offline mutations, or any Laravel changes. Add Expo Router, React Query providers, UI dependencies and feature screens as the API contract and package compatibility are approved.

## Quality strategy

- Type-check all app code in strict mode.
- Unit-test token storage boundaries, API error mapping, and role navigation once introduced.
- Test unauthorized, missing-link, empty, loading, offline, and expired-session states.
- Add integration tests for permission-sensitive writes and school isolation in Laravel after backend approval.
- Validate Android/iOS builds and accessible layouts on representative small/large screens before release.

## Dependency security note

The initial `npm audit --omit=dev` reports 20 transitive findings (7 moderate, 13 high), including `domutils`/`css-what` through the SVG dependency tree and `plist`/`minimatch` through Expo tooling. The available forced audit remediation proposes downgrading Expo to SDK 52, so it was not applied. Review these advisories and package maintainers' fixes before production; do not use `npm audit fix --force` as an automatic release fix.
