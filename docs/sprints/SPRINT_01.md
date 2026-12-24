# Sprint 01 - Existing System Audit

**Status:** Complete - awaiting owner review
**Date:** 2026-12-24

## Scope

Sprint 01 inspected:

- Laravel framework, dependencies, routes, authentication and authorization;
- models, controllers, services and migrations;
- deployed migration status;
- current React Native/Expo dependency and route baseline;
- existing mobile API stubs and preview screens;
- requirements, roadmap and feature documents.

No backend or mobile source changes were made.

## Verified backend baseline

- Laravel 13 and PHP 8.3;
- 273 registered web routes;
- 0 API routes;
- session `web` guard only;
- no Sanctum/Passport token implementation;
- Spatie permissions use the `web` guard;
- 65 migrations report as ran;
- student/parent portals are Inertia controllers;
- no native login, payment, push registration or versioned API contract.

## Verified mobile baseline

- Expo SDK 58.1.5;
- React Native 0.88.2;
- React 19.3.0;
- TypeScript 6.0.3;
- Expo Router;
- Axios, TanStack Query, Zustand, React Hook Form/Zod and SecureStore installed;
- TypeScript check passes;
- login and dashboards are preview-only.

## Deliverables

- [backend analysis](../backend-analysis.md)
- [database analysis](../database-analysis.md)
- [API integration plan](../api-integration-plan.md)
- [API inventory](../api/API_INVENTORY.md)
- [mobile architecture](../mobile-architecture.md)

## Findings requiring decisions

1. Adopt Sanctum personal access tokens or another approved native auth mechanism.
2. Define `/api/v1` JSON envelope and error/status conventions.
3. Map roles and permissions, including `principal`.
4. Define behavior for unlinked student and guardian accounts.
5. Reconcile announcement audience values.
6. Decide published-result rules.
7. Decide fee/payment scope and provider lifecycle.
8. Decide notification and device-token scope.
9. Confirm whether the mobile app supports only read workflows in its initial delivery.

## Acceptance

- [x] Findings are evidence-based;
- [x] Existing and proposed endpoints are clearly separated;
- [x] No destructive operation or migration was run;
- [x] Mobile and backend baseline are recorded;
- [x] Sprint 02 is not started.

## Approval required

Please review these Sprint 01 documents and approve one of the following:

- approve Sprint 02: Mobile Foundation;
- request corrections to the audit;
- provide decisions for one or more unresolved contract areas.
