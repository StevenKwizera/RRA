# User Activities

This file explains how user activities work in this system for the three main roles:

- Administrator
- Manager
- Analyst

It also shows how activities move from one role to another and which files handle each activity.

## 1. Main user roles in the system

The system defines these roles in the backend user model:

- `ADMINISTRATOR`
- `MANAGER`
- `ANALYST`

Main role source:

- Frontend route protection: `rra-tax-frontend/src/App.js`
- Frontend navigation by role: `rra-tax-frontend/src/components/Layout/Sidebar.js`
- Backend role enum: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/entity/User.java`
- Backend security rules: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/security/SecurityConfig.java`

## 2. Common activity flow for all users

Every user activity starts with the same foundation:

1. User logs in.
2. The system loads the current user and role.
3. The sidebar and routes change based on that role.
4. The user opens pages allowed for that role.
5. Pages call frontend API functions.
6. Frontend API functions call backend controllers.
7. Backend services read or update the database.

Main files for this shared flow:

- Login page: `rra-tax-frontend/src/pages/Login.js`
- Authentication context: `rra-tax-frontend/src/context/AuthContext.js`
- App routing: `rra-tax-frontend/src/App.js`
- API functions: `rra-tax-frontend/src/services/api.js`
- Auth controller: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/controller/AuthController.java`
- Auth service: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/service/AuthService.java`

## 3. Administrator activities

Administrator is the highest role in the system. This role can manage users, manage tax records, review messages, run reporting, and control admin-only actions.

### Admin main activities

- View full dashboard and system overview
- Recalculate totals
- Manage users
- Create, edit, and delete tax collections
- Create, edit, and delete declarations
- Search and inspect taxpayer profiles
- View advanced reporting
- Manage KPIs
- Review all messages in the system
- Publish admin visibility items
- Send password reset links

### Admin activity files

#### A. Dashboard and overview

- Page: `rra-tax-frontend/src/pages/Dashboard.js`
- API: `dashboardAPI` in `rra-tax-frontend/src/services/api.js`
- Backend: `DashboardController.java`
- Backend service: `DashboardService.java`

#### B. User management

- Page: `rra-tax-frontend/src/pages/UserManagement.js`
- API: `usersAPI.createUser`, `usersAPI.getAdminUsers`, `usersAPI.updateAdminUser`, `usersAPI.toggleUserStatus`, `usersAPI.deleteAdminUser`
- Backend controller: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/controller/UserManagementController.java`
- Backend service: `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/service/UserManagementService.java`

This is the main activity path for account creation and role assignment.

#### C. Tax collections and declarations (view only)

- Page: `rra-tax-frontend/src/pages/Admin.js` (read-only workspace)
- API: `taxesAPI`, `declarationsAPI`, `taxpayersAPI` (GET only for admin mutations)
- Backend controllers:
  - `TaxCollectionController.java`
  - `DeclarationController.java`
  - `AdminTaxpayerController.java`

Administrators review records. Creating, editing, deleting, and publishing moved to Manager (see section 4).

#### D. KPI management

- Page: `rra-tax-frontend/src/pages/KPIManagement.js`
- API: `kpisAPI`
- Backend controller: `KpiController.java`
- Backend service: `KpiService.java`

#### E. Reporting

- Page: `rra-tax-frontend/src/pages/Reporting.js`
- API: `reportsAPI`
- Backend controller: `ReportController.java`
- Backend service: `ReportService.java`

#### F. Password reset and account support

- Page: `rra-tax-frontend/src/pages/ResetPassword.js`
- API: `passwordResetAPI` and `usersAPI.sendAdminResetLink`
- Backend controller: `PasswordResetController.java`
- Backend service: `PasswordResetService.java`

#### G. Messaging and monitoring all messages

- Page: `rra-tax-frontend/src/pages/Collaboration.js`
- API: `messagesAPI`
- Backend controller: `MessagingController.java`
- Backend service: `MessagingService.java`

Important rule:

- Administrator can message everyone.
- Administrator can also open the `All Messages` view.

## 4. Manager activities

Manager focuses on operations monitoring, team follow-up, reviewing trends, and coordinating between analyst and admin.

### Manager main activities

- View dashboard with management summary
- **Record tax collections and declarations** (`/tax-operations`)
- **View taxpayer registry and operational records**
- **Publish paid, late, and audit taxpayer names** (dashboard + Tax Operations)
- Review revenue overview
- Monitor declarations
- Monitor compliance status
- Review analytics/performance
- Communicate with admin and analyst
- Follow up on issues found by analyst

#### Manager tax operations hub

- Page: `rra-tax-frontend/src/pages/TaxOperations.js`
- Component: `rra-tax-frontend/src/components/Admin/AdminWorkspace.js` (manager mode: `canManage`, `canPublish`)
- API: `taxesAPI`, `declarationsAPI`, `taxpayersAPI`, `publicationsAPI`
- Backend:
  - `TaxCollectionController.java` (POST/PUT/DELETE: MANAGER)
  - `DeclarationController.java` (POST/PUT/DELETE: MANAGER)
  - `PublicationController.java` (PATCH publish: MANAGER)
  - `AdminTaxpayerController.java` (GET: ADMINISTRATOR, MANAGER)

### Manager activity files

#### A. Dashboard

- Page: `rra-tax-frontend/src/pages/Dashboard.js`
- Sidebar role config: `rra-tax-frontend/src/components/Layout/Sidebar.js`

#### B. Declaration monitoring and review

- Pages:
  - `rra-tax-frontend/src/pages/Declaration.js`
  - `rra-tax-frontend/src/pages/LateDeclaration.js`
  - `rra-tax-frontend/src/pages/ComplianceRate.js`
- API: `declarationsAPI`
- Backend controller: `DeclarationController.java`
- Backend service: `DeclarationService.java`

#### C. Analytics review

- Page: `rra-tax-frontend/src/pages/Analytics.js`
- API: `analyticsAPI`
- Backend controller: `AnalyticsController.java`
- Backend service: `AnalyticsService.java`

#### D. Team communication

- Page: `rra-tax-frontend/src/pages/Collaboration.js`
- Backend service rule: `MessagingService.java`

Important rule:

- Manager can message `ADMINISTRATOR`
- Manager can message `ANALYST`
- Manager cannot use admin-only pages like reporting, KPI management, or admin control panel

## 5. Analyst activities

Analyst focuses on analysis, trends, compliance review, and identifying operational issues that should be escalated.

### Analyst main activities

- View analytics dashboard
- Review compliance trends
- Review late declarations
- Review declaration patterns
- View data integration page
- View governance/data quality page
- Send findings to manager

### Analyst activity files

#### A. Analytics and pattern review

- Page: `rra-tax-frontend/src/pages/Analytics.js`
- Backend: `AnalyticsController.java`
- Service: `AnalyticsService.java`

#### B. Compliance and declaration analysis

- Pages:
  - `rra-tax-frontend/src/pages/ComplianceRate.js`
  - `rra-tax-frontend/src/pages/LateDeclaration.js`
  - `rra-tax-frontend/src/pages/Declaration.js`
- API: `declarationsAPI`
- Backend: `DeclarationController.java`

#### C. Data operations visibility

- Pages:
  - `rra-tax-frontend/src/pages/DataIntegration.js`
  - `rra-tax-frontend/src/pages/Governance.js`

#### D. Communication to manager

- Page: `rra-tax-frontend/src/pages/Collaboration.js`
- Backend service rule: `MessagingService.java`

Important rule:

- Analyst can message `MANAGER`
- Analyst cannot directly message other analysts from the current messaging rules
- Analyst cannot access admin-only actions

## 6. How activities move from one role to another

This is the practical handoff flow inside the system.

### Analyst to Manager

The analyst normally starts with analysis activities:

1. Open analytics, compliance, late declaration, or declaration pages.
2. Identify patterns, delays, risk, or unusual compliance behavior.
3. Open messages in `Collaboration.js`.
4. Send findings to the manager.

Main handoff files:

- Analyst work pages: `Analytics.js`, `ComplianceRate.js`, `LateDeclaration.js`, `Declaration.js`
- Handoff page: `Collaboration.js`
- Handoff backend: `MessagingController.java` -> `MessagingService.java`

### Manager to Administrator

The manager reviews the analyst findings and decides whether admin action is required.

1. Manager checks the same operational pages.
2. Manager validates whether the issue is operational, compliance-related, or system-level.
3. Manager sends a message to administrator.
4. Administrator takes action in admin pages.

Main handoff files:

- Review pages: `Dashboard.js`, `Analytics.js`, `Declaration.js`, `LateDeclaration.js`, `ComplianceRate.js`
- Handoff page: `Collaboration.js`
- Admin action page: `Admin.js` or `UserManagement.js` or `Reporting.js`

### Administrator action and system update

After admin receives the issue:

1. Admin opens message thread.
2. Admin reviews taxpayer, declaration, user, KPI, or reporting area.
3. Admin updates records or user accounts.
4. The updated data becomes visible again on dashboard and analysis pages.

This means the activity cycle becomes:

`Analyst review -> Manager review -> Administrator action -> Updated dashboard/data -> Analyst reviews again`

## 7. Best activity map for your project work

If you want to work on user activities in this project, this is the easiest way to think about it:

### For login and role loading

- `rra-tax-frontend/src/context/AuthContext.js`
- `rra-tax-frontend/src/App.js`
- `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/controller/AuthController.java`

### For role-based menu and screen access

- `rra-tax-frontend/src/components/Layout/Sidebar.js`
- `rra-tax-frontend/src/App.js`

### For admin activities

- `rra-tax-frontend/src/pages/UserManagement.js`
- `rra-tax-frontend/src/pages/Admin.js`
- `rra-tax-frontend/src/pages/Reporting.js`
- `rra-tax-frontend/src/pages/KPIManagement.js`

### For manager activities

- `rra-tax-frontend/src/pages/Dashboard.js`
- `rra-tax-frontend/src/pages/Declaration.js`
- `rra-tax-frontend/src/pages/LateDeclaration.js`
- `rra-tax-frontend/src/pages/ComplianceRate.js`
- `rra-tax-frontend/src/pages/Analytics.js`

### For analyst activities

- `rra-tax-frontend/src/pages/Analytics.js`
- `rra-tax-frontend/src/pages/ComplianceRate.js`
- `rra-tax-frontend/src/pages/LateDeclaration.js`
- `rra-tax-frontend/src/pages/Declaration.js`
- `rra-tax-frontend/src/pages/DataIntegration.js`
- `rra-tax-frontend/src/pages/Governance.js`

### For activity handoff between users

- `rra-tax-frontend/src/pages/Collaboration.js`
- `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/controller/MessagingController.java`
- `rra-tax-backend/src/main/java/rw/gov/rra/taxdashboard/service/MessagingService.java`

## 8. Important system note

Frontend navigation shows what each role should use, but the real protected admin actions are enforced in the backend with role checks.

That means:

- Admin-only pages are protected in frontend routing
- Admin-only data changes are also protected in backend controllers with `@PreAuthorize("hasRole('ADMINISTRATOR')")`

## 9. Simple summary

In this system:

- Analyst finds issues and sends findings to manager
- Manager reviews and escalates to administrator
- Administrator performs the actual system-changing action
- Updated records appear again in dashboard, analytics, and compliance pages

So if you want to build or improve user activities, the most important files are:

- `App.js`
- `Sidebar.js`
- `Dashboard.js`
- `Collaboration.js`
- `UserManagement.js`
- `Admin.js`
- `api.js`
- backend controllers and services linked above
