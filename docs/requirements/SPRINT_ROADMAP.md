# BODHIKA – 12-Sprint Development Roadmap

**Planning assumption:** Approximately one week per sprint. Re-estimate after the system audit; this is not a guaranteed delivery schedule.

| Sprint | Name | Main outcome |
|---|---|---|
| 01 | Existing System Audit | Verified backend, database, API and mobile baseline |
| 02 | Mobile Foundation | Expo architecture, theme and shared components |
| 03 | Authentication & Authorization | Secure login and role-aware access |
| 04 | Role-Based Dashboards | Four role dashboards |
| 05 | Parent & Student Profiles | Profiles and parent-child access |
| 06 | Attendance | Attendance viewing and authorized marking |
| 07 | Fees & Payments | Fee details, verified payments and receipts |
| 08 | Timetable & Homework | Academic schedule and homework workflows |
| 09 | Examinations & Results | Exam schedule, marks and results |
| 10 | Notices & Notifications | Announcements and push notifications |
| 11 | Teacher & Admin Operations | Essential teacher and school-admin workflows |
| 12 | QA & Android Release | Regression, security, builds and release docs |

## Sprint 01 – Existing System Audit and Architecture
**Objective:** Understand both projects before changing code.

Tasks:
- Inspect Laravel version, dependencies, routes, middleware, auth, roles and permissions.
- Inspect models, controllers, services, policies, API resources and migrations.
- Compare migrations with actual database schema where accessible.
- Map actual relationships for schools, users, students, parents, teachers, classes, attendance, fees, payments, timetable, homework, exams, results, notices and notifications where present.
- Inventory existing APIs and identify gaps.
- Inspect Expo SDK, React Native version, router, dependencies and Android setup.

Deliverables:
- `docs/backend-analysis.md`
- `docs/database-analysis.md`
- `docs/api/API_INVENTORY.md`
- `docs/architecture/MOBILE_ARCHITECTURE.md`
- `docs/sprints/SPRINT_01.md`

Acceptance: findings are evidence-based; existing and proposed endpoints are clearly distinguished; no destructive changes.

## Sprint 02 – Mobile Foundation and Design System
Tasks:
- Confirm Expo-compatible dependencies.
- Configure TypeScript and Expo Router.
- Establish feature-based folders.
- Add BODHIKA theme and reusable components.
- Configure Axios, TanStack Query and Zustand.
- Configure environment-specific API URL handling.
- Add navigation shell and route placeholders.

Acceptance: app starts on Android; shared components and navigation work; no secrets committed; TypeScript and Expo Doctor findings reviewed.

## Sprint 03 – Authentication and Authorization
Backend: verify auth mechanism; implement/adapt login, logout, current-user and password recovery where supported; verify token lifecycle, throttling, role and school access.
Mobile: login, forgot password, secure token storage, session restoration, protected routes and logout.
Acceptance: valid/invalid login, token handling and server-side authorization are tested.

## Sprint 04 – Role-Based Dashboards
Backend: reuse or add authorized dashboard summary endpoints.
Mobile: Parent, Student, Teacher and School Admin dashboards with real summary cards and recent activity.
Acceptance: each role receives only permitted data; loading, empty and error states work.

## Sprint 05 – Parent and Student Profiles
Backend: verify profile and parent-child endpoints; add missing authorized read endpoints.
Mobile: parent profile, student profile, child selector where applicable, class and section details.
Acceptance: parent cannot access an unlinked child; student sees only their own permitted record.

