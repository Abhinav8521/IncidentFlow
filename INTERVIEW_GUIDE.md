# IncidentFlow — Technical Interview Guide

This guide helps you confidently explain, defend, and walk through every part of **IncidentFlow** during your Software Developer Intern interview at Frigga Cloud Labs. Every answer matches the actual code in this repository.

---

## 1. 60-Second Project Introduction

> "IncidentFlow is a full-stack MERN application I built for centralized IT incident and service management. In many organizations, technical problems get reported over scattered emails or chat messages, which causes unclear ownership and slow resolution. IncidentFlow solves that by giving three roles—Employees, Administrators, and Support Engineers—role-scoped workspaces powered by JWT authentication and strict backend RBAC.
>
> Every incident gets a unique human-readable ticket key like `INC-1001` via an atomic MongoDB counter, a priority-based SLA deadline, a controlled lifecycle (`OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`, plus reopening a resolved incident with a reason), comments, and an immutable activity timeline. On the backend, I enforce optimistic concurrency on updates, centralized error handling, input validation, helmet security headers, CORS restrictions, and rate limiting. The frontend is modular React with Vite featuring debounced search, multi-filter sorting, CSV export, confirmation modals, toast feedback, and hash routing so refreshes keep your current view."

---

## 2. Real-World Problem Solved

- **Problem**: Scattered emails, phone calls, and chat threads make IT outages hard to prioritize, assign, track, and audit.
- **Solution**: One centralized platform enforcing clear ownership, controlled status transitions, SLA visibility, and a timestamped audit trail from report to verified closure.
- **Scope boundary**: IncidentFlow tracks the *workflow* of resolving IT incidents; it does not auto-detect server outages or automatically fix infrastructure.

---

## 3. Complete Application Architecture

```mermaid
flowchart TD
    U[Employee / Admin / Engineer] --> F[React + Vite Frontend]
    F -->|fetch + Authorization: Bearer JWT| A[Express App: Helmet, CORS, Rate Limit, Logger]
    A --> R[Route Modules: auth, incidents, dashboard, users]
    R --> M[Middleware: auth HS256 JWT + requireRole]
    M --> C[Controllers: auth, incidents, users]
    C --> S[Services: workflow, sla, incidentKey]
    C --> V[Utils: validation]
    C --> DBM[Mongoose Models: User, Incident, Counter]
    DBM --> DB[(MongoDB / Atlas)]
```

### Frontend-to-Backend Request Lifecycle

Example: Engineer marks `INC-1001` as `RESOLVED`.
1. User enters resolution notes in `IncidentDetailView.jsx` and submits the form.
2. Client validates non-empty notes and calls `apiRequest('/incidents/:id/status', { method: 'PATCH', body })` in `frontend/src/api/client.js`.
3. `apiRequest` attaches `Authorization: Bearer <token>` from `sessionStorage`.
4. Express runs `helmet()`, `cors()`, `express.json({ limit: '64kb' })`, `requestLogger`, and `apiLimiter`.
5. `routes/incidents.js` runs `auth` middleware (`jwt.verify` with `algorithms: ['HS256']`, loads `User` from MongoDB).
6. `controllers/incidents.js -> updateStatus`:
   - Validates `id` is a valid MongoDB `ObjectId`.
   - Loads the incident scoped to `{ _id, assignedTo: req.user.id }`.
   - Calls `transitionAllowed(...)` in `services/workflow.js`.
   - Uses `findOneAndUpdate` matching `{ _id, status, assignedTo }` (optimistic concurrency guard) to update `status`, `resolutionNotes`, `resolvedAt`, and push an `activity` entry.
   - Re-populates references and serializes with computed `sla` and `availableActions`.
7. Frontend replaces `detail` state immediately (no extra GET), refreshes dashboard stats and list, and shows a success toast.

---

## 4. Database Schema Design

### `users` (`backend/src/models/User.js`)
- `name` (String, required, trimmed, 2–80 chars)
- `email` (String, required, unique, lowercase, trimmed, max 120 chars)
- `passwordHash` (String, required, `select: false` so hashes never leak in queries)
- `role` (enum: `employee` | `engineer` | `admin`, default `employee`)
- `timestamps` (`createdAt`, `updatedAt`)
- Index: `{ role: 1, name: 1 }` for fast engineer dropdown loading

### `incidents` (`backend/src/models/Incident.js`)
- `incidentKey` (String, unique sparse, uppercase, e.g. `INC-1001`)
- `title` (3–120 chars), `description` (10–4000 chars)
- `category` (enum of 8 IT categories), `priority` (enum: `Critical`, `High`, `Medium`, `Low`)
- `status` (enum: `OPEN`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, default `OPEN`)
- `reportedBy` (ObjectId ref `User`, required)
- `assignedTo` (ObjectId ref `User`, default `null`)
- `dueAt` (Date — SLA deadline computed from priority + `createdAt`)
- `resolutionNotes`, `resolvedAt`, `closedAt`, `reopenedCount`
- Embedded `comments[]` (`author`, `message`, `createdAt`)
- Embedded `activity[]` (`actor`, `action`, `createdAt`)
- Indexes:
  - `{ reportedBy: 1, createdAt: -1 }`
  - `{ assignedTo: 1, status: 1, createdAt: -1 }`
  - `{ status: 1, priority: 1, createdAt: -1 }`
  - `{ dueAt: 1, status: 1 }`

### `counters` (`backend/src/models/Counter.js`)
- `_id: 'incident'`, `seq: Number` (starts at `1000`, atomically incremented via `$inc: { seq: 1 }` in `services/incidentKey.js`).

---

## 5. Authentication & Authorization Flow

- **Registration** (`POST /api/auth/register`):
  - Validates name, email, and password (8–72 UTF-8 bytes, rejecting blank spaces).
  - Checks duplicate email cleanly (`409 Conflict`).
  - Hashes password with `bcryptjs` (12 salt rounds).
  - Hardcodes `role: 'employee'` so attackers cannot self-assign `admin` or `engineer`.
- **Login** (`POST /api/auth/login`):
  - Queries user explicitly with `.select('+passwordHash')`.
  - Verifies password with `bcrypt.compare`.
  - Issues HS256 JWT with `{ sub: user.id }`, expiring in `2h` (configurable via `JWT_EXPIRES_IN`).
- **Route Protection**:
  - `auth` middleware strictly checks `Authorization: Bearer <token>`, verifies signature + algorithm `HS256`, confirms the user still exists in MongoDB, and attaches `req.user`.
  - `requireRole(...roles)` enforces endpoint-level RBAC (`403 Forbidden`).
  - `getRoleScope(user)` enforces **row-level data scoping** in every MongoDB query (`admin`: all, `employee`: own reports, `engineer`: assigned incidents).
- **Frontend Session Expiry**:
  - `api/client.js` intercepts `401` responses on authenticated requests and triggers logout with an expiry banner.

---

## 6. Incident Lifecycle & Business Rules

```mermaid
flowchart LR
    OPEN -->|Admin assigns| ASSIGNED
    ASSIGNED -->|Assigned engineer starts| IN_PROGRESS
    IN_PROGRESS -->|Assigned engineer + notes| RESOLVED
    RESOLVED -->|Reporter or admin confirms| CLOSED
    RESOLVED -->|Reporter or admin + reason| IN_PROGRESS
```

- Employee can **edit** or **withdraw (delete)** only their own `OPEN` incident.
- Admin can **assign/reassign** `OPEN` or `ASSIGNED` incidents, triage details while not `CLOSED`, and delete any incident.
- **Reassigning** to the same engineer returns `409 Conflict`.
- **Resolution** requires non-empty `resolutionNotes`.
- **Reopening** requires a non-empty reason, resets `resolvedAt`, increments `reopenedCount`, and records both an activity item and a `[Reopened]` comment.
- **`CLOSED`** is terminal: no edits, status changes, or new comments allowed.
- **SLA targets**: Critical `4h`, High `24h`, Medium `72h`, Low `168h`. Health states: `ON_TRACK`, `AT_RISK` (last 25% of window), `BREACHED`, `MET`, `MISSED`.

---

## 7. Key Design Decisions & Trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| Embedded `comments` and `activity` | Keeps related incident updates in one document for fast single-query reads. | For huge tickets with 10,000+ comments, separate collections would scale better. |
| Atomic `Counter` for `INC-1001` | Prevents race-condition duplicate ticket IDs during concurrent creation. | Gaps can occur if a create fails after incrementing the counter (acceptable in ITSM). |
| Optimistic concurrency (`status` + `assignedTo` filter) | Prevents two users from overwriting each other's workflow transition simultaneously. | Requires the user to refresh on rare `409` conflicts. |
| `sessionStorage` for JWT | Clears token when tab closes; simple for stateless REST APIs. | Vulnerable to XSS if an attacker injects JS; production apps should prefer `HttpOnly; Secure; SameSite` cookies. |
| Vanilla React + CSS (no Redux/TypeScript) | Clean, readable, zero unnecessary boilerplate for a small MERN assessment. | Larger multi-team apps benefit from TypeScript and dedicated server-state caching (e.g., TanStack Query). |

---

## 8. Security Measures Implemented

1. Password hashing with `bcryptjs` (12 rounds) and `passwordHash` hidden by `select: false`.
2. Strict `Bearer <token>` header parsing and explicit `algorithms: ['HS256']` verification in `jwt.verify`.
3. Role-based AND ownership-based enforcement strictly on the backend (frontend hiding is UX only).
4. Public registration hardcodes `role: 'employee'` (prevents privilege escalation / mass assignment).
5. `helmet()` security headers, `x-powered-by` disabled, comma-separated `CORS` allowlist.
6. Separate rate limiters (`20 req/min` on login/register; `180 req/min` on `/api`).
7. Request body limit (`64kb`), explicit type/enum/ObjectId validation preventing NoSQL injection and array query pollution.
8. Regex metacharacter escaping on search queries (`escapeRegex`).
9. Client-side CSV formula-injection neutralization (`csvCell` prefixes `=`, `+`, `-`, `@` with `'`).
10. Zero secrets committed in Git; `.env` ignored by `.gitignore`; safe `.env.example` templates provided.

---

## 9. Testing Approach

- **Automated unit & API tests (`npm test` in `backend/`)**: 34 passing tests using Node's built-in test runner (`node --test`) + `supertest`, covering:
  - Lifecycle transitions, reopen rules, terminal `CLOSED`, `getAvailableActions`
  - SLA target calculation & states (`ON_TRACK`, `AT_RISK`, `BREACHED`, `MET`, `MISSED`)
  - Input validation, bcrypt 72-byte UTF-8 boundary, ObjectId checks, regex escaping
  - Express security headers, CORS, 404/400 JSON handling, JWT failure cases, duplicate email, RBAC 403s, query pollution rejection
- **Frontend production build**: `npm run build` in `frontend/` succeeds cleanly with zero warnings.
- **Browser UI verification**: Checked all screens, forms, modals, filters, refresh persistence, and mobile responsiveness.
- **Honest gap**: Live MongoDB Atlas integration tests require whitelisting the current machine's IP in Atlas Network Access (`ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` / SSL alert 80).

---

## 10. Genuine Code0 Usage

See [docs/CODE0_EXPERIENCE.md](docs/CODE0_EXPERIENCE.md). Be completely honest in your interview: clearly distinguish what was assisted by Code0 (once you run those VS Code activities yourself), what was assisted by other AI tools, and what you independently verified and tested.

---

## 11. 32 Probable Technical Interview Questions & Answers

### Architecture & MERN Basics
1. **Why did you choose the MERN stack for IncidentFlow?**
   Single-language JavaScript end-to-end reduces context switching, Express gives clean REST middleware composition, Mongoose models incident documents and embedded comments/activity naturally, and React handles role-based dashboard state cleanly.
2. **Walk me through your backend folder structure.**
   `routes/` maps HTTP paths and attaches auth/role middleware; `controllers/` handles request/response logic; `services/` holds reusable business rules (`workflow.js`, `sla.js`, `incidentKey.js`); `models/` defines Mongoose schemas; `middleware/` handles JWT verification, role checks, logging, and errors; `utils/` holds pure validation helpers.
3. **Why use `services/workflow.js` instead of putting `if` statements inside the controller?**
   Separating business rules into pure functions makes them easy to read, reuse across `updateStatus` and `getAvailableActions`, and unit test without needing Express or MongoDB.
4. **Why is `frontend/src/api/client.js` centralized?**
   It attaches the JWT header once, checks `VITE_API_URL`, handles network/non-JSON failures uniformly, converts API errors into `ApiError`, and centralizes `401` session-expiry logout.
5. **How does `app.js` differ from `server.js`?**
   `app.js` builds and exports the Express app without connecting to MongoDB or opening a port, which lets `supertest` import and test the API directly. `server.js` validates env vars, connects to MongoDB, starts listening, and handles graceful `SIGINT`/`SIGTERM` shutdown.

### MongoDB & Data Modeling
6. **Why embed `comments` and `activity` inside `Incident` instead of separate collections?**
   Incident detail views always load comments and activity together, and MVP tickets have modest history size. Embedding keeps reads to a single query and keeps updates atomic inside `findOneAndUpdate`.
7. **When would you move `comments` and `activity` to separate collections?**
   When tickets approach hundreds/thousands of comments, approach MongoDB's 16 MB document limit, or need independent pagination, search, or aggregation across all comments.
8. **How do you generate unique ticket IDs like `INC-1001` safely under concurrency?**
   Using a `Counter` collection with `findByIdAndUpdate('incident', { $inc: { seq: 1 } }, { new: true, upsert: true })`. MongoDB applies `$inc` atomically per document, so concurrent requests never receive the same sequence number.
9. **Which indexes did you add and why?**
   `{ reportedBy: 1, createdAt: -1 }` serves employee lists; `{ assignedTo: 1, status: 1, createdAt: -1 }` serves engineer queues; `{ status: 1, priority: 1, createdAt: -1 }` supports admin filtering; `{ dueAt: 1, status: 1 }` supports overdue SLA queries; `{ incidentKey: 1 }` unique sparse enforces ticket key uniqueness; `{ role: 1, name: 1 }` speeds up engineer dropdowns.
10. **How do dashboard stats scale without fetching every incident into Node memory?**
    Status, priority, and category counts use MongoDB aggregation (`$match` + `$group`). Only minimal fields (`dueAt`, `createdAt`, `resolvedAt`) are projected for SLA breach and average resolution calculations.
11. **What does `mongoose.set('strictQuery', true)` do?**
    It ensures query filters ignore fields not defined in the Mongoose schema, reducing unexpected query behavior.
12. **Why store `ObjectId` refs (`reportedBy`, `assignedTo`) instead of copying user names?**
    If a user updates their name, references via `.populate()` always reflect the current user record rather than stale duplicated strings.

### Authentication & Security
13. **How do you prevent someone from registering as an `admin` by sending `{ "role": "admin" }` in the request body?**
    `register` only destructures `{ name, email, password }` and explicitly passes `role: 'employee'` to `User.create`.
14. **Why set `passwordHash: { select: false }` on the User schema?**
    So accidental `User.find()` or `.populate()` calls never return password hashes over the API; login must explicitly request `.select('+passwordHash')`.
15. **Why enforce a 72-byte UTF-8 maximum password length?**
    Bcrypt silently truncates inputs beyond 72 bytes. Enforcing `Buffer.byteLength(password, 'utf8') <= 72` prevents surprising collisions with multi-byte Unicode characters.
16. **How do you prevent JWT algorithm confusion attacks?**
    `jwt.verify` explicitly passes `{ algorithms: ['HS256'] }`, and the middleware strictly checks that the header starts with `'Bearer '`.
17. **What happens if a user's token is still valid, but the user was deleted from MongoDB?**
    The `auth` middleware queries `User.findById(payload.sub)` and returns `401` if the user no longer exists.
18. **How do you prevent one employee from viewing or modifying another employee's incident by guessing its ID?**
    `findScopedIncident` queries `{ _id: id, ...getRoleScope(req.user) }`. For an employee, that requires `reportedBy: req.user.id`, so another user's incident returns `404` (doesn't even confirm existence).
19. **How do you protect against NoSQL injection?**
    Every body field is strictly type-checked (`typeof === 'string'`, allowlist enum check, `isValidObjectId`). Query parameters reject arrays (HTTP parameter pollution like `?status=OPEN&status=CLOSED`) because `typeof value !== 'string'` returns `400`.
20. **How do you prevent ReDoS or broken regex searches?**
    `escapeRegex()` escapes all regex metacharacters and search input is truncated to 100 characters before creating the case-insensitive `$regex`.
21. **What are the trade-offs of storing JWT in `sessionStorage`?**
    Pros: automatically cleared when the browser tab closes, no CSRF cookie setup needed. Cons: readable by JavaScript if XSS occurs, and logout cannot revoke a still-unexpired token server-side. Production hardening would move tokens to `HttpOnly; Secure; SameSite=Strict` cookies plus a refresh-token/denylist mechanism.
22. **Why did you NOT run `npm audit fix --force` for the `mongoose` advisory?**
    `npm audit --force` upgrades `mongoose` from v8 to v9 (a major breaking change). Blindly upgrading a database ODM before re-testing all queries, hooks, and Atlas connectivity risks breaking the app. I documented the advisories and planned a controlled upgrade branch instead.

### Business Logic & Concurrency
23. **How do you prevent race conditions when two admins assign the same incident at the same time?**
    `applyConcurrentUpdate` uses `findOneAndUpdate` with `{ _id, status: incident.status, assignedTo: currentAssignee }`. Only the first write matches; the second gets `null` and receives `409 Conflict` asking them to refresh.
24. **Why can't an engineer mark an incident `RESOLVED` without resolution notes?**
    In real IT support, closing out a ticket with no explanation leaves no knowledge base for recurring issues. Both frontend and backend enforce non-empty `resolutionNotes`.
25. **Why allow reopening `RESOLVED` incidents instead of jumping straight to `CLOSED`?**
    Fixes can fail under real user conditions. Allowing the reporter or admin to reopen `RESOLVED → IN_PROGRESS` with a required reason tracks repeat failures via `reopenedCount` while preserving audit history.
26. **How does your SLA calculation handle resolved vs. active incidents?**
    Active incidents compare `dueAt - now`: negative is `BREACHED`, final 25% of the SLA window is `AT_RISK`, otherwise `ON_TRACK`. Resolved/closed incidents compare `resolvedAt` against `dueAt` to classify as `MET` or `MISSED`.

### Frontend & UX
27. **Why debounce the search input?**
    Without debouncing, typing a 10-character query fires 10 list API calls immediately. Debouncing waits 300ms after the user stops typing, drastically reducing server load and avoiding out-of-order responses.
28. **Why does IncidentFlow use hash routing (`#incidents/<id>`)?**
    It persists the current view and open incident across page refreshes and enables browser Back/Forward buttons without adding `react-router-dom` or configuring server-side SPA rewrite rules.
29. **How do you prevent CSV formula injection in your export button?**
    In `frontend/src/utils/csv.js`, any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with a single quote (`'`) so spreadsheet apps treat it as plain text instead of an executable formula.
30. **Why return the populated incident from mutation endpoints (`PATCH`/`POST`)?**
    Previously, every mutation returned raw ObjectIds, forcing the frontend to issue a second `GET /api/incidents/:id`. Returning the populated document immediately cuts mutation latency and network calls in half.

### Process, Testing & Future Work
31. **What bugs did your audit catch in the original version?**
    Minified single-line source files, missing `.env.example` files, registration success displayed inside a red `.error` box, duplicate `+ Report incident` button on the Create form, Priority defaulting to `Critical`, search triggering dashboard stats fetches on every keystroke, loose Bearer header parsing, and unvalidated ObjectIds.
32. **If you had another week, what would you add next?**
    Upgrade Mongoose from v8 to v9 in a tested branch, switch JWT storage to `HttpOnly` cookies with refresh/revocation, add email/WebSocket notifications on assignment and SLA breach, separate large comments into their own collection, and deploy backend + frontend with CI running `npm test` and `npm run build` on every push.
