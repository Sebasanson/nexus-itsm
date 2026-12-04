# Nexus ITSM

Nexus ITSM is a role-based IT service management application for handling support tickets and tracking organizational assets. It demonstrates authenticated workflows for employees and IT staff, including ticket ownership, technician updates, asset history, and administrator-managed accounts.

## Features

- Secure sign-in with bcrypt password hashes and JWT sessions in HTTP-only cookies.
- Ticket creation, automatic `INC-` numbering, status and priority tracking, and assignment.
- Ticket comments stored with the ticket and displayed in chronological order.
- Employee ticket isolation enforced by the API using the authenticated account.
- Asset inventory with assignment, status updates, and a recorded history of changes.
- Administrator-managed user accounts and account activation status.
- Separate Docker-backed development and demo PostgreSQL environments.

## Roles and permissions

| Role | Permissions |
| --- | --- |
| **Administrator** | View all tickets and comments; create, edit, and delete tickets; add comments; manage all assets; create, edit, and deactivate user accounts. The system prevents removing the final active Administrator by deactivation or demotion. |
| **Technician** | View and manage tickets; update ticket status, priority, and assignment; add comments; view assets and update asset assignment or status. Technicians cannot change an asset's identity fields or delete assets. |
| **Employee** | Create tickets, view only tickets linked to their account, view those tickets' comments, and add comments to those tickets. Employee identity and ticket ownership come from the authenticated session. Employees do not have asset or user administration access. |

Permissions are checked by the backend API as well as reflected in the frontend navigation.

## Technology

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express
- **Database:** PostgreSQL, run locally with Docker Compose
- **Data access:** Prisma ORM with the PostgreSQL adapter
- **Authentication:** bcryptjs, JSON Web Tokens, HTTP-only cookies

## Architecture

```text
React + Vite browser app
        |  JSON API requests + HTTP-only session cookie
        v
Express API (authentication and role/ownership checks)
        |  Prisma Client / PostgreSQL adapter
        v
PostgreSQL
```

The frontend uses the API at `http://localhost:5000/api` by default. Set `VITE_API_URL` in the frontend environment if the API runs at a different origin. The backend loads its database and authentication configuration from local environment files. Development and demo use distinct database names, ports, and Docker volumes.

## Local development setup

### Requirements

- Node.js and npm
- Docker Desktop or Docker Engine with Docker Compose

### 1. Configure local environment files

From the repository root, copy the examples:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
```

Set `POSTGRES_PASSWORD` in the root `.env`. In `backend/.env`, set `DATABASE_URL` to use PostgreSQL on port `5432` and database `nexus_itsm`, using the same development database credentials as the Compose configuration. Set `JWT_SECRET` to a private random value of at least 32 characters. Keep real values in ignored local files; do not commit them.

### 2. Start PostgreSQL and prepare Prisma

Run these commands from the repository root. In the same PowerShell session, continue from the `backend` directory for the following backend commands:

```powershell
docker compose up -d postgres
cd backend
npm install
npm run prisma:dev -- migrate deploy
npm run prisma:dev -- generate
```

`migrate deploy` applies pending migrations without resetting the database. The Prisma wrapper explicitly selects the development environment and validates its expected database and port.

### 3. Create the first Administrator

For the one-time setup, set `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, and `INITIAL_ADMIN_DEPARTMENT` in the ignored `backend/.env` file. The setup script hashes the password and refuses to create another initial Administrator if one already exists. It defaults to development only when `NEXUS_ENV` is unset, so explicitly select development for this command:

```powershell
$env:NEXUS_ENV = 'development'
npm run seed:admin
Remove-Item Env:NEXUS_ENV
```

After successful setup, remove those four `INITIAL_ADMIN_*` values from `backend/.env`.

### 4. Start the API and frontend

In the `backend` directory:

```powershell
npm start
```

In a second terminal, from the `frontend` directory:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. The API runs on port `5000` by default. `npm run build` and `npm run lint` are available in `frontend`.

## Isolated demo environment setup

The demo uses its own database (`nexus_itsm_demo`), PostgreSQL host port (`5433`), and persistent Docker volume (`nexus_demo_postgres_data`). It does not use the development database or volume.

### 1. Configure demo environment

From the repository root, create the ignored demo environment file:

```powershell
Copy-Item backend/.env.demo.example backend/.env.demo
```

Edit `backend/.env.demo` and set the demo PostgreSQL password, matching `DATABASE_URL`, and a `JWT_SECRET` separate from development. Set four distinct demo account passwords of 12-72 UTF-8 bytes for `DEMO_ADMIN_PASSWORD`, `DEMO_TECHNICIAN_PASSWORD`, `DEMO_JAMES_PASSWORD`, and `DEMO_SARAH_PASSWORD`. Keep all credentials private and out of source control.

### 2. Start and migrate the demo database

From the repository root:

```powershell
docker compose --env-file backend/.env.demo -f docker-compose.demo.yml up -d
cd backend
npm install
npm run prisma:demo -- migrate deploy
npm run prisma:demo -- generate
```

The Prisma wrapper explicitly selects the demo environment and checks for the expected demo database and port.

### 3. Seed and run the demo

Only after migrations have completed, seed the empty demo database:

```powershell
npm run seed:demo
npm run start:demo
```

The seed command creates the four demo accounts, six sample tickets and their comments, five assets, and asset history. It refuses to seed when it detects existing application records and does not reset or delete data. To switch between environments, stop the current API and start it with `npm start` (development) or `npm run start:demo` (demo). Both modes use API port `5000` by default, so run one backend environment at a time. The frontend can remain running.

### Demo account emails

The demo seed creates the following accounts. **Passwords are intentionally not documented here.**

| Role | Name | Email |
| --- | --- | --- |
| Administrator | Avery Stone | `avery.stone@nexus-demo.test` |
| Technician | Alex Morgan | `alex.morgan@nexus-demo.test` |
| Employee | James Wilson | `james.wilson@nexus-demo.test` |
| Employee | Sarah Johnson | `sarah.johnson@nexus-demo.test` |

The `.test` email domain is reserved for testing and is not intended for delivery to real mailboxes.

## Database and environment notes

- Development PostgreSQL uses port `5432` and database `nexus_itsm`. `postgres_data` is the Compose volume key; with the default project name derived from this repository folder, Docker creates the volume `nexus-itsm_postgres_data` (the actual name can differ if you override the Compose project name).
- Demo PostgreSQL uses port `5433` and database `nexus_itsm_demo`. Its Compose volume key and explicit Docker volume name are both `nexus_demo_postgres_data`.
- `backend/.env` and `backend/.env.demo` hold local API credentials and secrets. The root `.env` holds the development Docker password. These files are ignored by Git; the tracked `.example` files contain placeholders.
- The backend start and Prisma commands select their environment explicitly: `npm start` / `npm run prisma:dev` for development, and `npm run start:demo` / `npm run prisma:demo` for demo.
- Use the matching Prisma wrapper for migrations and generation. Avoid direct Prisma commands that bypass the environment selector.
- Production deployment settings, hosting, and domain configuration are not included in this local development setup.

## Screenshots

Add portfolio screenshots here. Suggested views:

- Administrator dashboard
- Ticket list and ticket details
- Asset inventory and history
- Employee view showing only that employee's tickets
- User administration

<!-- Example: ![Administrator dashboard](docs/screenshots/admin-dashboard.png) -->
