# RRA Tax Dashboard

A full-stack tax administration dashboard for the Rwanda Revenue Authority (RRA). The project combines a Spring Boot backend, a React frontend, PostgreSQL storage, seeded demo data, reporting features, analytics, and administrative workflows for managing users and tax-related operational data.

## Project Overview

This system is built to support day-to-day monitoring and management of tax activity through a secure web dashboard. It includes:

- JWT-based authentication and protected routes
- Dashboard KPIs and revenue/compliance visualizations
- Tax collection and declaration management
- Late declaration and audit monitoring
- Analytics and reporting modules
- User administration and password reset flows
- Publication controls for selected paid, late, and audit records

## Tech Stack

### Frontend

- React 19
- React Router 7
- Recharts
- jsPDF, `xlsx`, `html2canvas`, `file-saver`
- Create React App tooling

### Backend

- Java 17
- Spring Boot 3.2
- Spring Web
- Spring Data JPA
- Spring Security
- PostgreSQL
- JWT (`jjwt`)
- Spring Mail

### Database

- PostgreSQL
- Hibernate/JPA with `ddl-auto=update`

## Repository Structure

```text
Final Project/
|-- README.md
|-- LOCAL_SETUP_GUIDE.md
|-- create_admin_user.sql
|-- docs/
|   `-- diagrams/
|-- rra-tax-backend/
|   |-- pom.xml
|   |-- extra_sql_dump.sql
|   `-- src/
`-- rra-tax-frontend/
    |-- package.json
    |-- .env
    `-- src/
```

## Main Modules

### Frontend Pages

The React app includes these main screens:

- Login
- Dashboard
- Total Taxes
- Declaration
- Late Declaration
- Compliance Rate
- In Audit
- Payment Delay
- User Management
- Data Integration
- Reporting
- Analytics
- Admin
- KPI Management
- Collaboration
- Governance
- User Profile

### Backend API Areas

The Spring Boot API is organized around these feature areas:

- `/api/auth` for login, registration, current-user lookup, admin bootstrap, and password changes
- `/api/dashboard` for KPI cards, charts, compliance metrics, and audit summaries
- `/api/declarations` for declaration listing, late declarations, compliance rate, and CRUD operations
- `/api/tax-collections` and `/api/taxes` for collection and totals data
- `/api/reports` for reporting endpoints
- `/api/analytics` for analytics overview data
- `/api/admin/users` for administrator-controlled user management
- `/api/admin/publications` for publication workflows
- `/api/password-reset` for reset request and confirmation flows
- `/api/messages` and `/api/users` for messaging and user-facing account data

## How the System Works

1. The frontend runs on `http://localhost:3000`.
2. The backend runs on `http://localhost:5000`.
3. The frontend reads `REACT_APP_API_URL` from `.env`, currently pointing to `http://localhost:5000/api`.
4. Users log in through `/api/auth/login`.
5. The backend returns a JWT token.
6. The frontend stores the token in `localStorage` and sends it on protected API requests.
7. Spring Security validates the token and authorizes access to protected routes and endpoints.

## Prerequisites

Install these before running the project locally:

- Java 17 or newer
- Maven 3.x
- Node.js and npm
- PostgreSQL

## Local Setup

### 1. Create the database

Create a PostgreSQL database named `rra_tax_db`.

Example:

```sql
CREATE DATABASE rra_tax_db;
```

### 2. Configure backend database access

The backend reads database settings from environment variables, with local defaults in `rra-tax-backend/src/main/resources/application.properties`.

Current defaults:

- Database URL: `jdbc:postgresql://localhost:5432/rra_tax_db`
- Username: `postgres`
- Password: `ksteven`
- Backend port: `5000`

If your local PostgreSQL password is different, either:

- update `SPRING_DATASOURCE_PASSWORD`, or
- edit `rra-tax-backend/src/main/resources/application.properties`

### 3. Load sample data

You have two supported options:

- Use `rra-tax-backend/extra_sql_dump.sql` to load a richer dataset into PostgreSQL
- Start the backend with an empty database and let `DataInitializer` seed default users and sample records automatically

The backend seeder creates default users and demo tax, declaration, and audit data when tables are empty.

### 4. Start the backend

From `rra-tax-backend`:

```powershell
mvn spring-boot:run
```

The API should be available at:

```text
http://localhost:5000/api
```

### 5. Start the frontend

From `rra-tax-frontend`:

```powershell
npm install
npm start
```

The app should open at:

```text
http://localhost:3000
```

## Default Login Accounts

The backend seed logic creates these users if they do not already exist:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@rra.gov.rw` | `password123` |
| Manager | `manager@rra.gov.rw` | `password123` |
| Analyst | `analyst@rra.gov.rw` | `password123` |

## Optional Admin Bootstrap

There are also two extra ways to create an administrator:

- Run [`create_admin_user.sql`](./create_admin_user.sql)
- Call `POST /api/auth/init-admin` to create `kwizerasteven2000@gmail.com` with password `password123`

## Configuration Notes

### Backend

Important backend properties:

- `server.port=5000`
- `spring.datasource.*` for PostgreSQL connectivity
- `jwt.secret` and `jwt.expiration`
- `cors.allowed.origins=http://localhost:3000,http://localhost:3001`
- mail settings under `spring.mail.*`

### Frontend

The frontend `.env` currently contains:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Security

- Authentication uses JWT
- Most API endpoints require a valid bearer token
- Admin-specific actions are protected with role checks such as `hasRole('ADMINISTRATOR')`
- Passwords are stored using BCrypt hashing

## Available Documentation

Additional project documentation is already included:

- [`LOCAL_SETUP_GUIDE.md`](./LOCAL_SETUP_GUIDE.md) for a Windows/local-first setup walkthrough
- [`docs/diagrams/README.md`](./docs/diagrams/README.md) for architecture and UML-style diagrams
- `docs/diagrams/class-diagram.svg`
- `docs/diagrams/use-case.svg`
- `docs/diagrams/scheme-diagram.svg`

## Common Development Commands

### Backend

```powershell
mvn spring-boot:run
mvn test
```

### Frontend

```powershell
npm start
npm test
npm run build
```

## Common Issues

### Backend cannot connect to PostgreSQL

Check:

- PostgreSQL is running
- `rra_tax_db` exists
- username and password match your local PostgreSQL setup

### Frontend cannot reach backend

Check:

- backend is running on port `5000`
- frontend `.env` points to `http://localhost:5000/api`
- no firewall or port conflict is blocking local access

### Login fails

Check:

- the backend started successfully
- the users table contains seeded users
- you are using one of the credentials listed above

## Suggested Demo Flow

If you want to quickly verify the project after setup:

1. Start PostgreSQL.
2. Start the backend.
3. Start the frontend.
4. Log in as `admin@rra.gov.rw` with `password123`.
5. Open the dashboard and confirm cards/charts show real data.
6. Visit declarations, analytics, reporting, and user management pages.

## Notes for Future Improvements

Potential next upgrades for the project:

- add a top-level architecture diagram to the root README
- add screenshots for key screens
- document deployment steps for production
- add a Postman collection or OpenAPI spec
- add CI instructions for backend and frontend testing

## License

No license file is currently included in this repository.
