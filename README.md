# IncidentFlow — IT Incident & Service Management Platform

**A full-stack MERN application for reporting, triaging, assigning, tracking, and resolving organizational IT incidents with SLA visibility and strict role-based access control.**

Developed for the Frigga Cloud Labs Software Developer Intern practical assessment.

---

## Problem Statement

Organizations frequently report technical issues through scattered emails, phone calls, and chat threads. This leads to unclear ownership, missed priorities, delayed resolution, and poor visibility into incident progress.

## Solution

**IncidentFlow** centralizes the IT incident lifecycle inside one structured web platform:

1. **Employees** report issues, track progress, edit or withdraw their own `OPEN` tickets, comment, confirm closure, or reopen resolved issues with a reason.
2. **Administrators** monitor organization-wide metrics and SLA breaches, triage priority/category, assign or reassign engineers, close/reopen resolved incidents, and remove invalid records.
3. **Support Engineers** manage their assigned queue, start investigation, record technical updates, and resolve incidents with required resolution notes.

> IncidentFlow manages the operational *workflow* of IT incident resolution. Actual technical repair takes place outside the platform.

---

## Key Features

- **Authentication & RBAC:** Employee self-registration, JWT login (HS256, 2-hour expiry), `bcryptjs` password hashing (12 rounds), and strict backend role + ownership enforcement.
- **Unique Ticket Identification:** Atomic sequential keys (`INC-1001`, `INC-1002`, ...) generated safely with a MongoDB counter document.
- **Priority-Based SLA Tracking:** Automatic SLA due dates (`Critical: 4h`, `High: 24h`, `Medium: 72h`, `Low: 7d`) with live health indicators (`On track`, `At risk`, `Breached`, `Met`, `Missed`).
- **Controlled Incident Lifecycle:** Enforced backend state machine (`OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`) plus controlled reopening (`RESOLVED → IN_PROGRESS` with required reason).
- **Optimistic Concurrency Protection:** Conditional atomic updates prevent conflicting concurrent edits or status changes (`409 Conflict`).
- **Collaboration & Audit Trail:** Embedded discussion comments and timestamped activity history on every incident.
- **Role-Scoped Dashboards:** MongoDB-aggregated KPI cards, status/priority/category breakdowns, SLA breach counts, and average resolution time.
- **Search, Multi-Filter, Sort & Export:** Debounced search (ticket key, title, description), status/priority/category filters, SLA breached & unassigned chips, sorting (`newest`, `oldest`, `priority`, `dueSoon`), pagination, and formula-injection-safe CSV export.
- **Polished Enterprise UI:** Modular React + Vite components, hash routing (refresh persistence), `401` auto-logout, confirmation modals, toast notifications, loading bar, inline validation with character counters, keyboard accessibility, and responsive layout.

---

## User Roles & Permissions

| Capability | Employee | Administrator | Engineer |
|---|---|---|---|
| View incidents | Own reports | All incidents | Assigned incidents |
| Report incidents | Yes | No | No |
| Edit details | Own `OPEN` incidents | Non-closed incidents (triage) | No |
| Delete / withdraw | Own `OPEN` incidents | Any incident | No |
| Assign / reassign engineers | No | `OPEN` / `ASSIGNED` | No |
| Start investigation & resolve | No | No | Own assigned incidents |
| Close or reopen `RESOLVED` | Own reports | Yes | No |
| Comment on non-closed incidents | Accessible only | All non-closed | Accessible only |
| View dashboard stats | Own reports | All incidents | Assigned incidents |

---

## Incident Lifecycle

```mermaid
flowchart LR
    A[OPEN] -->|Admin assigns| B[ASSIGNED]
    B -->|Assigned engineer starts| C[IN_PROGRESS]
    C -->|Assigned engineer + notes| D[RESOLVED]
    D -->|Reporter or admin confirms| E[CLOSED]
    D -->|Reporter or admin + reason| C
```

Invalid transitions, missing resolution notes, missing reopen reasons, same-engineer reassignments, and operations on `CLOSED` incidents are rejected by backend business rules.

---

## Application Screenshots

> *Note: Screenshots below are from the initial deployed Atlas demo build; capture refreshed screenshots after whitelisting your IP in Atlas and running `npm run seed:incidents`.*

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

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, JavaScript (ES Modules), CSS3 |
| Backend | Node.js, Express 4, REST APIs |
| Database | MongoDB / MongoDB Atlas, Mongoose 8 |
| Security & Auth | JWT (`jsonwebtoken`, HS256), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` |
| Testing | Node.js built-in test runner (`node --test`), `supertest`, browser testing |
| Tooling | VS Code, Git, GitHub |

---

## Architecture

```mermaid
flowchart TD
    U[Employee / Admin / Engineer] --> F[React + Vite Frontend]
    F -->|REST + Bearer JWT| A[Express App: Helmet, CORS, Rate Limit, Logger]
    A --> R[Routes: auth, incidents, dashboard, users]
    R --> M[Middleware: HS256 JWT auth + requireRole]
    M --> C[Controllers: auth, incidents, users]
    C --> S[Services: workflow, sla, incidentKey]
    C --> V[Utils: validation]
    C --> D[Mongoose Models: User, Incident, Counter]
    D --> DB[(MongoDB / Atlas)]
```

### Database Collections

| Collection | Main Fields | Key Indexes |
|---|---|---|
| `users` | `name`, `email`, `passwordHash` (`select: false`), `role`, timestamps | unique `email`, `{ role: 1, name: 1 }` |
| `incidents` | `incidentKey`, `title`, `description`, `category`, `priority`, `status`, `reportedBy`, `assignedTo`, `dueAt`, `resolutionNotes`, `resolvedAt`, `closedAt`, `reopenedCount`, `comments[]`, `activity[]`, timestamps | unique sparse `incidentKey`, `{ reportedBy: 1, createdAt: -1 }`, `{ assignedTo: 1, status: 1, createdAt: -1 }`, `{ status: 1, priority: 1, createdAt: -1 }`, `{ dueAt: 1, status: 1 }` |
| `counters` | `_id: 'incident'`, `seq` | `_id` primary key |

---

## Project Structure

```text
IncidentFlow/
├── backend/
│   ├── scripts/
│   │   ├── seed.js                 # Seeds demo accounts (admin, 2 engineers, employee)
│   │   └── seedIncidents.js        # Seeds 25 realistic demo incidents (idempotent + key/SLA backfill)
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── auth.js
│   │   │   ├── incidents.js
│   │   │   └── users.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errors.js
│   │   │   └── logger.js
│   │   ├── models/
│   │   │   ├── Counter.js
│   │   │   ├── Incident.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── dashboard.js
│   │   │   ├── incidents.js
│   │   │   └── users.js
│   │   ├── services/
│   │   │   ├── incidentKey.js
│   │   │   ├── sla.js
│   │   │   └── workflow.js
│   │   ├── utils/validation.js
│   │   └── app.js
│   ├── tests/
│   │   ├── api.test.js
│   │   ├── sla.test.js
│   │   ├── validation.test.js
│   │   └── workflow.test.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── AuthView.jsx
│   │   │   ├── ConfirmModal.jsx
│   │   │   ├── CreateIncidentView.jsx
│   │   │   ├── DashboardView.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── IncidentDetailView.jsx
│   │   │   ├── IncidentListView.jsx
│   │   │   ├── IncidentTable.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── Toast.jsx
│   │   ├── constants/incidents.js
│   │   ├── utils/
│   │   │   ├── csv.js
│   │   │   └── format.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── screenshots/
│   ├── CODE0_EXPERIENCE.md
│   ├── PROJECT_PLAN.md
│   └── TEST_REPORT.md
├── INTERVIEW_GUIDE.md
├── .gitignore
└── README.md
```

---

## REST API Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & DB connection health check |
| `POST` | `/api/auth/register` | Public | Register a new `employee` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive HS256 JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |
| `GET` | `/api/incidents` | Role-scoped | List with `search`, `status`, `priority`, `category`, `assigned`, `overdue`, `sort`, `page`, `limit` |
| `POST` | `/api/incidents` | Employee | Create incident with auto `INC-xxxx` key & SLA deadline |
| `GET` | `/api/incidents/:id` | Role-scoped | Full incident detail, comments, activity, `sla`, `availableActions` |
| `PATCH` | `/api/incidents/:id` | Owner (`OPEN`) / Admin (non-closed) | Edit/triage incident fields (recomputes SLA if priority changes) |
| `DELETE` | `/api/incidents/:id` | Owner (`OPEN`) / Admin | Delete/withdraw incident |
| `PATCH` | `/api/incidents/:id/assign` | Admin | Assign or reassign engineer (`OPEN` / `ASSIGNED`) |
| `PATCH` | `/api/incidents/:id/status` | Authorized role | Start, resolve (notes required), reopen (reason required), or close |
| `POST` | `/api/incidents/:id/comments` | Role-scoped (non-closed) | Add discussion comment |
| `GET` | `/api/dashboard/stats` | Role-scoped | Status, priority, category, critical, unassigned, overdue SLA, avg. resolution hours |
| `GET` | `/api/users/engineers` | Admin | List support engineers for assignment dropdown |

Protected endpoints require `Authorization: Bearer <token>`.

---

## Prerequisites

- Node.js 20+ (LTS recommended), npm, and Git
- MongoDB Atlas cluster (with current IP whitelisted in Network Access) or local MongoDB instance

## Local Setup & Installation

### 1. Clone the repository

```powershell
git clone https://github.com/Abhinav8521/IncidentFlow.git
cd IncidentFlow
```

### 2. Configure and start the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Update `backend/.env` with your own values (never commit `.env`):

```env
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER.mongodb.net/incidentflow?retryWrites=true&w=majority
JWT_SECRET=REPLACE_WITH_64_BYTE_HEX_SECRET
JWT_EXPIRES_IN=2h
CLIENT_ORIGIN=http://localhost:5173
DEMO_PASSWORD=ChangeMe123!
```

Generate a strong `JWT_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Seed demo users and 25 fictional incidents (idempotent; safely backfills missing `incidentKey`/`dueAt` on existing demo items):

```powershell
npm run seed:all
npm run dev
```

API runs at `http://localhost:5000`.

### 3. Configure and start the frontend

Open a second terminal from the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend runs at [http://localhost:5173](http://localhost:5173).

### Demo Accounts

| Role | Name | Email |
|---|---|---|
| Administrator | Demo Admin | `admin@example.test` |
| Engineer | Demo Engineer | `engineer@example.test` |
| Engineer | Priya Nair | `engineer2@example.test` |
| Employee | Demo Employee | `employee@example.test` |

Use the `DEMO_PASSWORD` value you configured in `backend/.env` before running `npm run seed`.

---

## Testing

### Automated Backend Tests

```powershell
cd backend
npm test
```

Latest verified run: **34 passed, 0 failed** across 5 suites (`workflow`, `getAvailableActions`, `sla`, `validation`, and HTTP `api` security/RBAC tests).

### Frontend Production Build

```powershell
cd frontend
npm run build
```

Latest verified run: **built cleanly** (`vite build`, 38 modules, 0 errors).

### Dependency Security Audit

- `frontend`: **0 vulnerabilities** (`npm audit --omit=dev`).
- `backend`: `mongoose@8.9.5` pulls `mongodb` driver versions flagged by 3 critical advisories (fixed in `mongoose@9.14.1`, a **major breaking upgrade**). It was intentionally not force-upgraded without full regression testing against live MongoDB Atlas.

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for full test results and items pending Atlas IP whitelisting.

---

## Documentation & Interview Prep

- [Project Plan](docs/PROJECT_PLAN.md)
- [Testing Report](docs/TEST_REPORT.md)
- [Code0 Development Experience](docs/CODE0_EXPERIENCE.md) *(3–5 genuine VS Code Code0 activities must be completed manually and recorded honestly)*
- [Interview Guide](INTERVIEW_GUIDE.md) *(architecture walkthrough + 32 tailored interview Q&As)*

---

## Known Limitations

- JWTs are stored in `sessionStorage` (cleared when tab closes, simpler for stateless REST, though `HttpOnly` cookies + refresh tokens are preferred in production against XSS).
- Logout clears the local token without a server-side token denylist.
- Embedded comments/activity suit small-to-medium workloads; high-volume enterprise tickets would split them into separate collections.
- `mongoose` remains on v8 pending controlled v9 upgrade testing.
- No automated email/WebSocket notifications, file attachments, or public cloud deployment yet.

## Future Improvements

- Controlled upgrade to `mongoose` v9 and re-verification with live Atlas tests.
- `HttpOnly; Secure; SameSite` cookie authentication with refresh token rotation.
- Real-time notifications (WebSockets / email alerts on assignment and SLA breach).
- File attachments for incident screenshots and logs.
- GitHub Actions CI running `npm test` and `npm run build` on every push.

## Author

**Abhinav Kumar**
GitHub: [@Abhinav8521](https://github.com/Abhinav8521)
Repository: [https://github.com/Abhinav8521/IncidentFlow](https://github.com/Abhinav8521/IncidentFlow)
