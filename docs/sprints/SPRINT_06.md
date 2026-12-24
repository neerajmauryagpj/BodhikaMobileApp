# Sprint 06 — Complete School Setup

## Scope and status

Implemented Classes, Sections, Subjects, Shifts, and Holidays using the existing Laravel schema and web validation as the source of truth. No fields or business rules were added beyond the decisions confirmed before implementation. Sprint 07 has not started.

## Backend changes

**Added**

- `app/Http/Controllers/Api/SchoolSetupController.php`
- `app/Http/Controllers/SchoolAdmin/Concerns/AuthorizesSchoolSetup.php`
- `app/Services/SchoolSetupDeletionGuard.php`
- `database/migrations/2026_12_24_090000_add_school_setup_permissions.php`
- `database/migrations/2026_12_24_091000_add_school_setup_unique_indexes.php`
- `tests/Feature/Api/SchoolSetupControllerTest.php`
- `tests/Feature/SchoolAdmin/SchoolSetupAuthorizationTest.php`

**Modified**

- `routes/api.php`
- `database/seeders/RolePermissionSeeder.php`
- `app/Http/Controllers/SchoolAdmin/ClassController.php`
- `app/Http/Controllers/SchoolAdmin/SectionController.php`
- `app/Http/Controllers/SchoolAdmin/SubjectController.php`
- `app/Http/Controllers/SchoolAdmin/ShiftController.php`
- `app/Http/Controllers/SchoolAdmin/HolidayController.php`
- `resources/js/Pages/SchoolAdmin/Classes/Index.tsx`
- `resources/js/Pages/SchoolAdmin/Sections/Index.tsx`
- `resources/js/Pages/SchoolAdmin/Subjects/Index.tsx`
- `resources/js/Pages/SchoolAdmin/Shifts/Index.tsx`
- `resources/js/Pages/SchoolAdmin/Holidays/Index.tsx`

## Mobile changes

**Added**

- `src/core/api/school-setup-api.ts`
- `src/features/school-setup/SchoolSetupDashboardScreen.tsx`
- `src/features/school-setup/SchoolSetupResourceScreen.tsx`
- `src/features/school-setup/SchoolSetupDetailScreen.tsx`
- `src/features/school-setup/SchoolSetupFormScreen.tsx`
- `src/features/school-setup/SchoolSetupClassPicker.tsx`
- `src/features/school-setup/SchoolSetupPageFrame.tsx`
- `src/features/school-setup/school-setup-error.ts`
- `app/school-setup/index.tsx`
- `app/school-setup/[resource].tsx`
- `app/school-setup/[resource]/[id].tsx`
- `app/school-setup/form.tsx`

**Modified**

- `src/features/admin/AdminModulesScreen.tsx` — routes the School Setup module to its dashboard.

## API changes

All endpoints require Sanctum authentication and use `/api/v1/school/`:

| Resource | Collection | Detail | Create | Update | Delete |
|---|---|---|---|---|---|
| Classes | `GET /classes` | `GET /classes/{id}` | `POST /classes` | `PUT /classes/{id}` | `DELETE /classes/{id}` |
| Sections | `GET /sections` | `GET /sections/{id}` | `POST /sections` | `PUT /sections/{id}` | `DELETE /sections/{id}` |
| Subjects | `GET /subjects` | `GET /subjects/{id}` | `POST /subjects` | `PUT /subjects/{id}` | `DELETE /subjects/{id}` |
| Shifts | `GET /shifts` | `GET /shifts/{id}` | `POST /shifts` | `PUT /shifts/{id}` | `DELETE /shifts/{id}` |
| Holidays | `GET /holidays` | `GET /holidays/{id}` | `POST /holidays` | `PUT /holidays/{id}` | `DELETE /holidays/{id}` |

Collections support bounded pagination and search. Sections and Subjects can be filtered by `class_id`; Holidays can be filtered by date range. The API derives `school_id` from the authenticated user and validates related Classes against that school.

School Admin can manage the resources, Principal can read them, and all other roles are denied. Deletes and relationship moves are rejected when protected dependent records exist. Duplicate constraints match the approved policy and reserve values after soft deletion where applicable.

## Database changes

The two approved migrations were applied to the configured local database. They add School Setup permissions and unique indexes for school/class-scoped duplicates. A pre-migration read-only scan found no existing duplicate groups for the approved keys.

## Acceptance and validation

| Check | Result |
|---|---|
| Laravel full test suite | Passed — 24 tests, 124 assertions |
| Laravel Vite production build | Passed |
| Mobile TypeScript check | Passed |
| Expo Doctor | Passed — 20/20 |
| Targeted Laravel Pint check | Passed |
| Migration status | Both Sprint 06 migrations show `Ran` |
| Visual screenshots | Not captured; Expo Web crashes during existing SecureStore session restoration, and Android emulator tooling is unavailable |
| Sprint 07 | Not started |

## Pending issue

Expo Web visual review remains blocked by the current web token-restoration path calling an unavailable native `expo-secure-store` method. This Sprint 06 change does not alter token persistence or security behavior to work around that unrelated platform issue.
