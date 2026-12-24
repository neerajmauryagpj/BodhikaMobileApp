# BODHIKA – Master Product & Technical Requirements

**Target:** Android first, iOS later  
**Backend:** Existing Laravel application and MySQL database  
**Mobile:** React Native + Expo + TypeScript

## 1. Project locations
- Laravel: `C:\Users\acer\Desktop\projects\genius-school-management-system`
- Mobile: `C:\Users\acer\Desktop\projects\BodhikaMobileApp`

Confirm both paths exist in the development environment before editing.

## 2. Product vision
Build one school-management mobile app supporting Parent, Student, Teacher and School Admin roles. The app communicates with the existing Laravel backend through authenticated REST APIs. It must never connect directly to MySQL.

## 3. Core principles
1. Inspect before modifying.
2. Reuse existing Laravel business logic, models, services, authentication and database relationships.
3. Do not assume table names, fields, relationships, routes or business rules.
4. Do not rebuild the backend from scratch.
5. Do not break the existing Laravel web application.
6. Do not delete existing data or run destructive migrations.
7. Do not claim a feature is complete until implemented and tested.
8. Work one sprint at a time and wait for approval between sprints.

## 4. Roles and expected capabilities

### Parent
- View own profile and only children linked to their account.
- Switch between linked children where supported.
- View attendance, timetable, homework, examinations, published results, fees, payment history, receipts, notices and notifications.

### Student
- View own profile, attendance, timetable, homework, examinations, published results, notices and notifications.

### Teacher
- View own profile, assigned classes, subjects and permitted student lists.
- Mark attendance, create/manage homework and enter marks only where authorized by existing school rules.

### School Admin
- View and manage school-level students, teachers, classes, attendance, fees, reports and notices according to existing permissions.

All authorization must be enforced by Laravel. Hiding a mobile screen is not a security control. Verify parent-child links, teacher assignments, record ownership and school boundaries on every protected request.

## 5. Functional modules
1. Authentication and session management.
2. Role-based dashboards.
3. Parent and student profiles.
4. Student and teacher directory/management.
5. Attendance.
6. Fees, payments and receipts.
7. Timetable.
8. Homework and attachments.
9. Examinations and results.
10. Notices and announcements.
11. In-app and push notifications.
12. Settings and account actions.

These are desired capabilities, not proof that the current backend already supports them. Audit and record gaps first.

## 6. Proposed technology

### Mobile
- React Native, Expo and TypeScript.
- Expo Router.
- NativeWind and gluestack-ui, subject to compatibility with the installed Expo SDK.
- Axios, TanStack Query and Zustand.
- React Hook Form and Zod.
- Expo SecureStore.
- Expo Notifications or an approved push provider.
- Lucide React Native.

Use Expo-compatible package versions, `npx expo install` for Expo native packages, and `npx expo-doctor` after dependency changes.

### Backend
- Existing Laravel application and MySQL database.
- Existing authentication/authorization packages where suitable.
- Versioned REST API, preferably `/api/v1` if compatible with current conventions.

Do not perform major framework upgrades without a separate compatibility assessment and approval.

## 7. Brand and UI
- Navy: `#082B59`
- Royal Blue: `#1263A5`
- Orange: `#FF8500`
- White: `#FFFFFF`
- Background: `#F5F7FB`

Use a modern, accessible, consistent design with reusable components, readable typography, responsive layouts and loading, empty, offline and error states.

## 8. Integration requirements
- Centralized API client and environment-based base URL.
- Secure token handling based on the actual Laravel auth mechanism.
- Typed request/response models.
- Centralized error handling, timeouts and pagination.
- No secrets or database credentials in the mobile app.
- Physical devices must use a reachable LAN IP, not `localhost`.
- Production API traffic must use HTTPS.

Proposed endpoint names in planning documents are not proof that endpoints exist. Derive the actual API contract from inspected routes, controllers, resources and validation rules.

## 9. Authentication and security
- Inspect whether the backend uses Sanctum, Passport, JWT or another mechanism.
- If Sanctum is used, verify mobile personal access token support; do not confuse it with SPA cookie authentication.
- Store mobile tokens in Expo SecureStore, not plain text or AsyncStorage.
- Enforce roles, school isolation and record ownership server-side.
- Validate all inputs and protect uploads.
- Apply rate limits to sensitive endpoints.
- Use database transactions for critical financial operations.
- Verify payment status server-side or through trusted gateway callbacks. Never trust a client-only success response.
- Do not log passwords, tokens or payment secrets.

## 10. Database change policy
The existing database is the source of truth. Before schema changes, inspect migrations and actual schema, identify dependencies, document rollback, and back up the database. Prefer additive migrations. Obtain approval for destructive or high-risk changes. Never run `migrate:fresh`, drop tables, truncate data or delete records as part of this project.

## 11. Quality requirements
- TypeScript checks pass.
- Expo Doctor findings are reviewed.
- Laravel tests pass and changed behavior has feature tests.
- Role, ownership and school-isolation tests exist.
- Screens handle loading, empty, error and offline states.
- Core flows are tested on a physical Android device.
- Existing Laravel web workflows are regression-tested.
- No production workflow relies on mock data.

## 12. Documentation
Maintain:
- `docs/requirements/` – product and technical requirements.
- `docs/architecture/` – mobile, backend and database architecture.
- `docs/api/` – endpoint inventory, API contract and integration status.
- `docs/sprints/` – scope, tests, decisions and completion reports.

## 13. Initial release acceptance criteria
- All four roles can authenticate using real backend authentication.
- Each role receives the correct dashboard and permitted modules.
- Access boundaries are enforced server-side.
- Implemented modules use real Laravel APIs.
- Attendance and fee workflows follow existing business rules.
- Payment status is securely verified.
- Android app builds and runs on a physical device.
- Critical tests pass and release instructions are documented.
