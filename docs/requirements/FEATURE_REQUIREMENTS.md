# BODHIKA – Feature Requirements by User Role

**Purpose:** Functional scope reference for the mobile app and Laravel API integration.  
**Authority:** Existing Laravel code, database schema and approved school business rules. This document describes desired capabilities; it does not claim the APIs already exist.

## 1. Shared application features

| Feature | Requirement |
|---|---|
| Startup | Load app configuration and restore a valid session |
| Authentication | Sign in through existing backend authentication |
| Session | Secure token storage, logout and expiry handling |
| Role routing | Route using role returned by authenticated backend |
| School context | Use authenticated school context; do not trust arbitrary client school IDs |
| Profile | Show permitted fields for authenticated user |
| Notifications | In-app notifications and push handling when configured |
| Settings | Account preferences and logout |
| UI states | Loading, empty, offline, error and retry states |

### Current mobile profile API scope

The mobile profile is currently read-only. Account identity is loaded from
`GET /api/v1/me`; parent/student linked school details and teacher assignments
come from the authenticated `GET /api/v1/dashboard` response. The current API
does not provide a profile-update endpoint, so the app must not offer profile
editing until an authorized update contract is added.

## 2. Parent features

| Module | Mobile capability | Backend authorization |
|---|---|---|
| Dashboard | Child summary, attendance, fee due, homework and notices | Only linked children |
| Child selector | Switch linked children if multiple are supported | Only linked children |
| Student profile | View student, class and section details | Verify parent-child link |
| Attendance | Summary, calendar and history | Linked child only |
| Fees | Fee heads, dues and payment history | Linked child and permitted financial fields |
| Receipts | View/download where supported | Verify receipt ownership |
| Timetable | View child's timetable | Linked child's academic context |
| Homework | View homework and due dates | Correct class/section |
| Examinations | View schedule | Correct academic context |
| Results | View published results | Linked child and publication rules |
| Notices | View applicable notices | School and audience targeting |
| Notifications | View relevant alerts | Authenticated parent |

## 3. Student features

| Module | Mobile capability | Backend authorization |
|---|---|---|
| Dashboard | Academic summary and recent updates | Own data only |
| Profile | View own profile | Own record |
| Attendance | Summary and history | Own record |
| Timetable | Daily/weekly timetable | Own class/section |
| Homework | Homework and due dates | Own class/section |
| Examinations | Examination schedule | Own academic context |
| Results | Published results | Own results and publication rules |
| Notices | Applicable notices | Audience and school scope |
| Notifications | Own alerts | Authenticated student |

## 4. Teacher features

| Module | Mobile capability | Backend authorization |
|---|---|---|
| Dashboard | Assigned classes, schedule and pending work | Authenticated teacher assignments |
| Profile | Own profile | Own record |
| Classes | Assigned classes/sections | Assigned classes only |
| Students | Permitted student lists | Authorized assignments only |
| Attendance | Mark/view attendance | Validate assignment, date, class and duplicates |
| Homework | Create/view/edit | Permitted classes and subjects |
| Examinations | View exam information | Assigned academic scope |
| Marks entry | Enter/update marks where supported | Verify exam, subject and assignment |
| Notices | Relevant notices | Applicable audience |
| Notifications | Own alerts | Authenticated teacher |

## 5. School Admin features

Align this scope with actual Laravel roles and permissions.

| Module | Mobile capability | Backend authorization |
|---|---|---|
| Dashboard | School operational summaries | Authorized school only |
| Students | Search/list/view and approved actions | School and permission scope |
| Teachers | Search/list/view and approved actions | School and permission scope |
| Classes | View/manage classes and sections where supported | School and permission scope |
| Attendance | Summaries and reports | School and permission scope |
| Fees | Fee summaries and payment records | Financial permission checks |
| Notices | Create/publish/manage | Notice-management permission |
| Notifications | Relevant alerts | Authenticated admin scope |
| Settings | Permitted school settings | Explicit settings permission |

## 6. Shared UI states
Every data-driven screen must support:
- Initial loading.
- Pull-to-refresh where appropriate.
- Empty results.
- API/network error with retry.
- Unauthorized/session-expired response.
- Pagination or incremental loading for long lists.
- Form validation.
- Success/failure feedback for writes.
- Safe handling of unavailable images and attachments.

## 7. API contract requirements
For every endpoint document:
- HTTP method and path.
- Authentication and permission requirements.
- School/record ownership checks.
- Query parameters and pagination.
- Request body and validation.
- Response schema and example.
- Error status codes.
- Side effects and audit behavior.
- Related mobile screen.
- Automated test coverage.

Endpoint names in planning notes are suggestions only. The actual contract must follow inspected Laravel code and approved API design.

## 8. Business rules to verify before implementation
- Parent-to-student relationships and multiple children.
- Attendance statuses, edits, cut-off dates and duplicate rules.
- Fee heads, installments, discounts, fines, concessions and balances.
- Payment gateway, verification, refunds and receipts.
- Timetable periods, substitutions and holidays.
- Homework audience, due dates and attachments.
- Examination schedules, grading, publication and corrections.
- Notice audiences and scheduling.
- Notification preferences and device-token lifecycle.
- School, branch and academic-year boundaries.

Do not invent or reimplement these rules in the mobile app. Laravel remains authoritative.

## 9. Out of scope unless approved
- New payment gateway/provider.
- Biometric or GPS attendance.
- Chat/direct messaging.
- Video classes/live streaming.
- Transport tracking.
- Library management.
- Payroll/HR.
- AI chatbot or AI-generated academic recommendations.
- New school subscription/billing system.

## 10. Feature acceptance checklist
A feature is accepted only when its scope and roles are clear, existing backend rules have been inspected, the API contract is documented, server-side authorization is tested, the mobile UI uses the real API, UI states work, ownership and school isolation are verified, regression tests pass and documentation is updated.
