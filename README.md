# IncidentFlow — IT Incident & Service Management Platform

**A full-stack MERN application for reporting, assigning, tracking and resolving organizational IT incidents.**

Developed for the Frigga Cloud Labs Software Developer Intern practical assessment.

## Overview

Organizations often report technical problems through emails, calls or messages, making ownership and resolution progress difficult to track. IncidentFlow centralizes this process: employees report issues, administrators assign support engineers, engineers investigate and resolve issues, and the reporter or administrator confirms closure. The actual technical repair happens outside the platform, remotely or on-site as appropriate.

## Key Features

- Employee registration and JWT-based login with bcrypt password hashing.
- Three role-based workspaces with server-side authorization and incident ownership checks.
- Incident reporting with category, priority, title and description.
- Administrator assignment and controlled incident status transitions.
- Resolution notes, comments and timestamped activity history.
- Role-scoped dashboard analytics calculated from MongoDB records.
- Incident search, filtering and pagination.
- Input validation, centralized error handling and responsive CSS interface.
- Demo data scripts and automated workflow unit tests.

## User Roles

| Capability | Employee | Administrator | Engineer |
|---|---|---|---|
| View incidents | Own reports | All incidents | Assigned incidents |
| Report incidents | Yes | No | No |
| Assign engineers | No | Yes | No |
| Start investigation and resolve | No | No | Own assignments |
| Close resolved incidents | Own reports | Yes | No |
| Comment on accessible non-closed incidents | Yes | Yes | Yes |
| View dashboard | Own reports | All incidents | Assigned incidents |

## Incident Lifecycle

```mermaid
flowchart LR
    A[OPEN] -->|Admin assigns| B[ASSIGNED]
    B -->|Engineer starts| C[IN_PROGRESS]
    C -->|Engineer adds resolution notes| D[RESOLVED]
    D -->|Reporter or admin confirms| E[CLOSED]
```

Example: An employee reports that the company website is unavailable. An administrator assigns an engineer, who starts investigation, repairs the affected service and records resolution notes. The reporter or administrator then closes the incident. Invalid transitions are rejected by backend business rules.

## Application Screenshots

### Login
![Login page](docs/screenshots/Login.png)

### Employee Registration
![Registration page](docs/screenshots/Registration.png)

### Administrator Dashboard
![Administrator dashboard](docs/screenshots/Admin-dashboard.png)

### Employee Dashboard
![Employee dashboard](docs/screenshots/Employee-dashboard.png)

### Engineer Dashboard
![Engineer dashboard](docs/screenshots/Engineer-dashboard.png)

### Incident List
![Incident list](docs/screenshots/IncidentList.png)

### Report an Incident
![Create incident form](docs/screenshots/create%20incident%20form.png)

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js, REST APIs |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Testing | Node.js built-in test runner, manual browser testing |
| Development | VS Code, Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    U[Employee / Admin / Engineer] --> F[React frontend]
    F -->|HTTP REST requests| R[Express routes]
    R --> M[Authentication and role middleware]
    M --> C[Controllers]
    C --> S[Incident workflow rules]
    C --> D[Mongoose models]
    S --> C
    D --> DB[(MongoDB Atlas)]
```

The backend separates routing, authentication, controllers, data models and incident lifecycle rules. The frontend communicates with the backend through REST APIs. Comments and activity history are embedded in incident documents to keep related updates together and simplify the MVP.

### Database Design

| Collection | Main fields |
|---|---|
| `users` | name, email, passwordHash, role, timestamps |
| `incidents` | title, description, category, priority, status, reportedBy, assignedTo, resolutionNotes, resolvedAt, closedAt, comments, activity, timestamps |

`reportedBy`, `assignedTo`, comment authors and activity actors reference user documents. Indexes support reporter and engineer incident queries. Dashboard statistics use database aggregation and role-specific filtering.

## Project Structure

```text
IncidentFlow/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/incidents.js
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/workflow.js
│   │   └── app.js
│   ├── scripts/
│   │   ├── seed.js
│   │   └── seedIncidents.js
│   ├── tests/workflow.test.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   └── style.css
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── screenshots/
│   ├── PROJECT_PLAN.md
│   ├── TEST_REPORT.md
│   └── CODE0_EXPERIENCE.md
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js 20 or newer (prefer a supported LTS release), npm and Git.
- MongoDB Atlas cluster with a database user and the current client IP allowed in Network Access.
- A local copy of this repository.

### 1. Configure the backend

From the repository root, open PowerShell:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with your own values:

```env
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER.mongodb.net/incidentflow?retryWrites=true&w=majority
JWT_SECRET=REPLACE_WITH_RANDOM_SECRET
CLIENT_ORIGIN=http://localhost:5173
DEMO_PASSWORD=ChangeMe123!
```

Generate a random JWT secret using:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Use the actual Atlas hostname and URL-encode special characters in the database password. Never commit `.env` or real credentials. The example demo password is for isolated demonstration environments only.

### 2. Seed demo data and start the API

```powershell
npm run seed
node scripts/seedIncidents.js
npm run dev
```

Backend: `http://localhost:5000`

### 3. Start the frontend

Open a second terminal from the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend environment variable is:

```env
VITE_API_URL=http://localhost:5000/api
```

Open [http://localhost:5173](http://localhost:5173).

### Demo Accounts

| Role | Email |
|---|---|
| Administrator | admin@example.test |
| Employee | employee@example.test |
| Engineer | engineer@example.test |

Use the `DEMO_PASSWORD` configured before running the user seed script. The demo incident script adds 25 fictional incidents across multiple priorities and lifecycle stages; four are unassigned and 21 are assigned to the demo engineer.

## REST API Reference

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public; employee registration only |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/incidents` | Role-scoped |
| POST | `/api/incidents` | Employee |
| GET | `/api/incidents/:id` | Role-scoped |
| PATCH | `/api/incidents/:id/assign` | Administrator |
| PATCH | `/api/incidents/:id/status` | Authorized lifecycle transition |
| POST | `/api/incidents/:id/comments` | Accessible, non-closed incidents |
| GET | `/api/dashboard/stats` | Role-scoped |
| GET | `/api/users/engineers` | Administrator |
| GET | `/api/health` | Public |

Protected requests require an `Authorization: Bearer <token>` header. The API uses HTTP status codes to communicate successful requests, validation failures, authentication failures, access restrictions and conflicting workflow updates.

## Planning and Development Approach

The project was scoped as a small functional application rather than a complete enterprise IT service management suite. Development focused on defining the problem and role permissions, designing the incident lifecycle and data models, implementing the backend and frontend, integrating Atlas, populating realistic demo data, improving the interface and documenting verification results.

See [Project Plan](docs/PROJECT_PLAN.md) for requirements, milestones and acceptance criteria.

## Testing and Debugging

Run the automated workflow tests from the backend directory:

```powershell
npm test
```

Observed during local development:

- MongoDB Atlas connectivity was restored after troubleshooting network access and connection settings.
- Invalid credentials were rejected and successful engineer login was demonstrated.
- The demo seed script reported successful insertion of 25 incidents.
- The engineer dashboard displayed 21 assigned incidents, including six in progress and four active critical incidents.

The original generated source included six passing workflow unit tests; rerun them against the current version before submission. Full lifecycle, authorization, validation and filtering tests must be recorded according to actual results in the [Testing Report](docs/TEST_REPORT.md). Dashboard display alone does not prove all authorization rules or database counts are correct.

## AI-Assisted Development

ChatGPT assisted with initial implementation, troubleshooting, demo data generation, UI styling and documentation. The assessment separately requires actual use of the Code0 VS Code extension for 3–5 development activities.

The [Code0 Development Experience](docs/CODE0_EXPERIENCE.md) records the development task, suggestions received, changes accepted or rejected, independent verification and outcome for each activity. Code0 completion is not claimed until those activities are performed and documented.

## Security and Known Limitations

- Passwords are hashed with bcryptjs; JWTs expire after two hours.
- JWTs are stored in browser sessionStorage, which remains vulnerable to successful cross-site scripting. Logout clears the local token but does not revoke it on the server.
- Role and ownership checks are enforced by the backend; public registration creates employee accounts only.
- IncidentFlow tracks technical work but does not automatically detect or repair infrastructure failures.
- Real-time notifications, SLA tracking, advanced user management and attachments are outside the MVP scope.
- Embedded comments and history are suitable for small workloads; large-scale usage would require additional data design and operational safeguards.
- Full integration testing and public deployment are not yet verified.

## Future Enhancements

Real-time notifications, SLA monitoring, advanced reporting, automated integration tests, improved frontend component separation and production deployment hardening.

## Project Documentation

- [Project Plan](docs/PROJECT_PLAN.md)
- [Testing Report](docs/TEST_REPORT.md)
- [Code0 Development Experience](docs/CODE0_EXPERIENCE.md)

