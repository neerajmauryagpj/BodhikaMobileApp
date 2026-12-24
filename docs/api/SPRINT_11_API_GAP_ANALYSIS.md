# Sprint 11 — HR Operations API Gap Analysis

## Status

**Implemented; acceptance evidence updated.** The user authorized moving to Sprint 12. This records implementation and available checks, not device/web QA completion.

## Existing backend behavior reused

- Leave types, requests and approval fields already exist.
- Salary structures and payroll snapshots already exist.
- Payroll generation reuses salary components and staff attendance counts with the existing fallback for missing attendance.
- Existing permissions are `leave.view`, `leave.apply`, `leave.approve`, `payroll.view`, `payroll.generate` and `payslip.download`.
- Teacher role now receives `leave.view` and `leave.apply` so linked staff records can submit leave through the same ownership rules.

## API contract

All routes require Sanctum and derive school ownership from the authenticated account.

- Leave types: paginated list/create/update/soft-delete; delete is blocked while requests reference the type.
- Leave requests: list/detail/create/approve-reject/cancel. Pending overlap, weekday count, annual balance and same-school active staff are validated by Laravel.
- Salary structures: paginated active staff, salary component list and authorized save.
- Payroll: paginated records/stats, detail, generation and paid-status update. Generation and net salary reuse existing salary/attendance data rules.

## Mobile work

- Leave list with status chips, submit, cancel, approve/reject and approval-note states.
- Leave type list with add/edit/delete and active/paid configuration.
- Payroll and salary tabs, payroll month/status filters, generation, paid status and salary component editing.
- Admin Modules exposes Leave Requests and Payroll.

## Verification

- `HrOperationsApiControllerTest`: **3 tests, 29 assertions passed** after the leave active-filter correction.
- Full Laravel regression suite passed during Sprint 12 verification: **57 tests, 508 assertions**.
- Laravel route registration: all Sprint 11 endpoints registered successfully.
- PHP Pint formatting completed successfully for the controller and routes.
- Mobile `npm run type-check` passed after the leave-selector correction and again during Sprint 12 verification.

## Remaining acceptance

- Verify existing web leave/payroll workflows.
- Complete role/device/API visual checks for School Admin, Principal and linked Teacher staff accounts.
- Verify payslip download/PDF behavior if a dedicated PDF endpoint is required; the existing web screen uses print rendering and no queued PDF endpoint exists.
- Sprint 12 has been authorized; do not infer completion of these remaining Sprint 11 QA items.
