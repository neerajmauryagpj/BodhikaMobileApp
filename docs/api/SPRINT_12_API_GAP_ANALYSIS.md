# Sprint 12 — Finance Management API Gap Analysis

## Status

**In progress.** School-scoped finance APIs and mobile finance/ledger screens are implemented. The full Laravel suite and mobile TypeScript check pass. Product-owner acceptance, device verification and payment-model decisions remain open.

## Existing backend behavior and schema reused

- `fee_categories` stores school-owned category name/type/description/active state.
- `fee_structures` stores school, class, category, academic year, amount, due date, frequency and active state.
- `fee_payments` stores the student/structure, due/paid values, discount, fine, date/month, method, status and globally unique receipt number.
- Collection derives `amount_due` from the active same-school fee structure matching the student's class. It does not accept a client-declared status or due amount.
- Payment status and balance are computed server-side. Discounts/fines are bounded by the fee amount.
- Category/structure deletion is blocked while referenced. Student and parent ledger access follows the linked student/guardian profile and school.
- No migration or new finance schema was added.
- The existing receipt hook generated per-school counters even though `receipt_no` is globally unique; cross-school collections could collide. It now generates a server-side random receipt suffix to maintain global uniqueness. Receipt references are not sequential.

## API contract

All endpoints require Sanctum. School routes use the existing school-role middleware and explicitly constrain records and foreign keys to the authenticated school.

| Method | Endpoint | Authorization and behavior |
|---|---|---|
| GET | `/api/v1/school/fees/classes` | `fees.structure`; same-school class options |
| GET | `/api/v1/school/fees/students` | `fees.collect`; safe student options, searchable by name/admission number |
| GET/POST/PUT/DELETE | `/api/v1/school/fees/categories[/{categoryId}]` | Read requires `fees.view`; writes require `fees.structure`; dependent delete returns 409 |
| GET/POST/PUT/DELETE | `/api/v1/school/fees/structures[/{structureId}]` | Read requires `fees.view`; writes require `fees.structure`; class/category must belong to same school; dependent delete returns 409 |
| GET | `/api/v1/school/fees/payments` | `fees.view`; filterable/paginated payments and collection/outstanding stats |
| GET | `/api/v1/school/fees/payments/{paymentId}` | `fees.view`; same-school receipt details |
| POST | `/api/v1/school/fees/payments` | `fees.collect`; server-authoritative staff payment recording; throttled |
| GET | `/api/v1/student/fees` | Student role; only own linked ledger |
| GET | `/api/v1/parent/fees` | Parent role; only linked children's ledgers |

## Mobile work

- Finance tabs for recorded payments, fee structures and categories.
- Category/structure creation and authorized payment recording.
- Class/category/structure/student selection sheets and native date/month pickers.
- Student and parent fee balances/history use authenticated ledger APIs.
- Student search is limited to 100 matches per request; the payment form exposes search by name or admission number.
- Payment records show existing server-issued receipts. Mobile does not initiate a gateway checkout or claim online payment success.

## Verification

- `FeeManagementApiControllerTest`: **4 tests, 37 assertions passed**, including tenant isolation, ownership, permissions, server-derived amount/status, overpayment rejection, receipt access and cross-school receipt uniqueness.
- Full Laravel suite: **57 tests, 508 assertions passed**.
- PHP Pint: changed backend controller/model/routes/tests pass formatting check.
- Mobile `npm run type-check`: passed.
- All 13 `/api/v1/school/fees` routes register.

## Known gaps and remaining acceptance

- Existing tables do not model installment transactions separately. A fee payment row holds one due/paid state; this implementation does not invent a repeat-installment workflow.
- The payment create endpoint is rate-limited but has no idempotency key/persistence; clients must not automatically retry an ambiguous create request. Safe payment retry behavior requires an approved schema/API design.
- No checkout provider, server-verified payment webhook, waiver/wallet/ledger schema, scheduled late-fine calculation or receipt PDF endpoint exists. These remain unimplemented.
- Verify existing web collection and receipt pages against the changed receipt format and run role/device visual checks.
- Product owner approval is required for installment/idempotency and online payment requirements before adding schema or provider integration. Do not start Sprint 13 until Sprint 12 acceptance is explicitly approved.
