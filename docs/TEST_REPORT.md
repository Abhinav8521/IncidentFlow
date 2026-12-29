# IncidentFlow — Testing Report

## 1. Testing Objective

Verify authentication, role-based authorization, incident lifecycle business rules, SLA evaluation, input validation, error handling, API security headers, UI responsiveness, and production build quality.

## 2. Testing Environment

- **Runtime:** Node.js `v24.12.0`, npm `11.6.2`
- **Backend:** Express `4.21.2`, Mongoose `8.9.5`, `node --test`, `supertest`
- **Frontend:** React `18.3.1`, Vite `6.4.6`
- **Browser UI Verification:** Built-in webview browser (`1280×800`, `850×800`, `390×844`) connected to a local preview mock server using the real `workflow.js` and `sla.js` services and the 25 demo incidents dataset.

## 3. Automated Backend Test Suite (`npm test`)

Command:

```powershell
cd backend
npm test
```

**Actual result:** **34 passed, 0 failed** (5 test suites, exit code `0`).

| Suite | Count | Status | Coverage |
|---|---:|---|---|
| `incident workflow transitions` | 9 | Pass | Start investigation, unassigned engineer denial, admin/employee denial, no skipped stages, required resolution notes, reporter/admin close, reopen with required reason, terminal `CLOSED` |
| `getAvailableActions` | 4 | Pass | Edit/delete/comment permissions for employee (`OPEN` vs `ASSIGNED`), admin actions (`OPEN` / `RESOLVED`), locked comments when `CLOSED` |
| `SLA calculation and evaluation` | 6 | Pass | Priority SLA hours, `dueAt` math, `ON_TRACK`, `AT_RISK`, `BREACHED`, `MET`, `MISSED` |
| `validation helpers` | 6 | Pass | Trimmed string bounds, email validation, password rules incl. whitespace & 72-byte UTF-8 ceiling, ObjectId check, regex escaping, pagination clamping |
| `HTTP API security, validation, and RBAC` | 9 | Pass | `/api/health` + Helmet headers, CORS allow/deny, 404 JSON, malformed JSON 400, missing/non-Bearer/invalid/expired JWT 401, register validation & duplicate email 409, RBAC 403s, invalid enum/sort/array query pollution 400, invalid ObjectId & object-injection body 400 |

## 4. Production Frontend Build (`npm run build`)

Command:

```powershell
cd frontend
npm run build
```

**Actual result:** **Pass** — `vite build` transformed 38 modules cleanly (`dist/index.html`, CSS `18.65 kB` / `4.85 kB` gzip, JS `184.83 kB` / `57.61 kB` gzip) with 0 errors and 0 warnings.

## 5. Browser UI & Responsive Verification

Tested against a temporary local preview API (because MongoDB Atlas rejected connections from this machine's IP — see Section 6).

| ID | Workflow | Expected Result | Result |
|---|---|---|---|
| UI-01 | Login & Register toggle | Clean switch between Sign in and Create employee account; demo email chips populate email | Pass |
| UI-02 | Admin login & dashboard | KPI cards, metric strip (SLA breached, awaiting closure, closed, avg. resolution), status/priority/category breakdowns, recent incidents table with `INC-xxxx` & SLA badges | Pass |
| UI-03 | Search by ticket ID (`INC-1001`) | Filters to 1 matching row; Clear filters restores 25 rows | Pass |
| UI-04 | Filter & sort (`Category: API`, `Sort: Highest priority`) | Returns matching incidents ordered `Critical` → `High` | Pass |
| UI-05 | Delete confirmation modal + `Escape` | Opens `ConfirmModal`; `Escape` dismisses cleanly without deleting | Pass |
| UI-06 | Assign engineer | Updates status `OPEN → ASSIGNED`, updates assignee, adds activity item, shows toast | Pass |
| UI-07 | Add comment | Renders comment in Discussion, appends `Comment added` to Activity timeline, shows toast | Pass |
| UI-08 | Refresh persistence (hash routing) | Reloading `#incidents/inc-1005` stays on `INC-1005` with persisted discussion/activity | Pass |
| UI-09 | Employee report incident | Hides duplicate header `+ Report incident` button on Report view, defaults priority to `Medium — 72h SLA`, redirects to new incident (`INC-1026`) with green toast | Pass |
| UI-10 | Console & network check | Zero console errors, zero alert error banners, 0/50 failed network requests (`status >= 400`) | Pass |
| UI-11 | Mobile `390×844` layout | Zero horizontal page overflow (`scrollWidth <= innerWidth`), unclipped `Sign out` & nav items (fixed after initial catch) | Pass |
| UI-12 | Narrow-desktop `850×800` layout | 2×2 metric strip with no orphaned dividers, all 5 lifecycle pills on 1 row (fixed after initial catch) | Pass |

### Bugs Found & Fixed During Testing

1. **Mobile horizontal overflow (`390×844`):** Fixed `.nav-links` / `.account` flex sizing (`min-width: 0`, `overflow-x: auto`, compact mobile padding, hidden redundant scrollbar track).
2. **Narrow-desktop metric strip & lifecycle wrapping (`850×800`):** Replaced fragile vertical divider elements with clean CSS grid (`repeat(4, 1fr)` → `repeat(2, 1fr)`) and tightened `.steps` pill sizing.
3. **SLA boundary label (`Overdue 0.0h`):** Updated `formatSlaLabel` in `frontend/src/utils/format.js` to display `Just breached` / `Due now` when within 3 minutes of the boundary.

## 6. Live MongoDB Atlas Integration Testing (Blocked)

An isolated end-to-end integration test script targeting a separate database (`incidentflow_test`, leaving `incidentflow` untouched) was executed against the Atlas cluster in `backend/.env`.

**Actual result:** **Blocked** — `MongooseServerSelectionError` with OpenSSL `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` (SSL alert number 80). This indicates the current machine's outbound IP address is not whitelisted in MongoDB Atlas Network Access.

### Tests Not Yet Re-Executed Against Live MongoDB Atlas

- Full CRUD + RBAC + concurrency test script against live Atlas (`incidentflow_test`).
- Re-running `npm run seed:all` against live Atlas to seed `engineer2@example.test` and backfill `incidentKey`/`dueAt` on existing demo incidents.
- Fresh-install walkthrough using live Atlas credentials.

**Action required:** Add your current IP in **MongoDB Atlas → Network Access → Add IP Address**, then run `npm run seed:all` inside `backend/` and verify all flows against the live database.

## 7. Dependency Security Audit (`npm audit --omit=dev`)

| Package | Result | Details |
|---|---|---|
| `frontend` | **0 vulnerabilities** | Clean |
| `backend` | **2 critical advisories (transitive `mongodb` driver via `mongoose@8.9.5`)** | `npm audit fix --force` proposes `mongoose@9.14.1` (major breaking upgrade). Intentionally **not** force-upgraded without live Atlas regression testing. |
