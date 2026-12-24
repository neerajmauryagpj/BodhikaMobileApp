# Sprint 10 — HR Setup & Organization API Gap Analysis

## Status

**In progress.** Department and designation API/mobile workflows have been implemented. Focused API tests and the final mobile type-check remain pending; the user declined the validation command batch.

## Existing schema and authorization

- `departments` already has `school_id`, name, optional code/description and soft deletes.
- `designations` already has `school_id`, nullable `department_id`, name/description and soft deletes.
- Staff references departments and designations through nullable foreign keys.
- Existing permissions are `staff.view`, `staff.create`, `staff.edit` and `staff.delete`; no separate organization-setup permission family exists.
- There is no head-of-department column or relationship in the existing department schema.
- No migration or new business field was introduced.

## Implemented API contract

All endpoints require Sanctum and the existing school-role route middleware. The controller checks the relevant `staff.*` permission and explicitly scopes records and relationships to the authenticated user's school.

| Method | Endpoint | Authorization and behavior |
|---|---|---|
| GET | `/api/v1/school/departments` | `staff.view`; paginated searchable list with code and staff/designation counts |
| POST | `/api/v1/school/departments` | `staff.create`; validates name, code and description |
| GET | `/api/v1/school/departments/{departmentId}` | `staff.view`; same-school details and counts |
| PUT | `/api/v1/school/departments/{departmentId}` | `staff.edit`; same-school update |
| DELETE | `/api/v1/school/departments/{departmentId}` | `staff.delete`; returns 409 while active staff/designations reference it; otherwise soft delete |
| GET | `/api/v1/school/designations` | `staff.view`; paginated searchable list, optional same-school department filter and staff count |
| POST | `/api/v1/school/designations` | `staff.create`; permits no department, but validates any supplied department is active and in the same school |
| GET | `/api/v1/school/designations/{designationId}` | `staff.view`; same-school details including department |
| PUT | `/api/v1/school/designations/{designationId}` | `staff.edit`; validates department ownership and blocks department reassignment while staff are assigned |
| DELETE | `/api/v1/school/designations/{designationId}` | `staff.delete`; returns 409 while active staff reference it; otherwise soft delete |

List responses retain `data`, `meta`, `links` and `message`; additional fields and `capabilities` do not remove the fields consumed by existing staff-form lookup clients. Department/designation pagination defaults to 50, preserving the previous lookup endpoints' behavior.

## Mobile work

- Added searchable, paginated department and designation lists with detail navigation.
- Added create/edit forms with field validation and a dismissible department-selection sheet.
- Added delete confirmation and explicit API conflict/error presentation.
- Actions use server-returned permission capabilities; the backend remains authoritative.
- Connected Department and Designation tiles from the Admin Modules HR Setup section.

## Verification

- Pint completed successfully on the added/changed PHP controller, routes and focused test before the last school-count scoping refinement.
- The focused `HrOrganizationApiControllerTest` covers CRUD, permission checks, same-school isolation, invalid cross-school department assignment, preventing staff/designation relationship drift and dependent-delete conflicts. Its first run exposed a test fixture using a role excluded by the existing school-role middleware; the fixture was corrected to `school-admin`. The corrected run was not completed because the user declined the validation command batch.
- The mobile TypeScript check initially identified two unsupported error-color token references; both were changed to the existing visual palette. The final type-check was declined and is not confirmed.
- Existing staff directory and web HR workflows were not behaviorally regression-tested in this increment.

## Remaining acceptance

- Rerun the focused Laravel API test and full Laravel regression suite.
- Rerun mobile `npm run type-check`; perform API-backed role and device checks.
- Verify existing staff create/edit lookup options and web Department/Designation CRUD.
- Review department deletion and soft-deleted dependent-record expectations with the product owner if they differ from the active-reference guards.
- Obtain product-owner acceptance before Sprint 11.
