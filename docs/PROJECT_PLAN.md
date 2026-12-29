# IncidentFlow — Project Plan

## 1. Problem Statement

Organizations frequently report IT incidents through emails, phone calls, and messaging applications. This leads to unclear ownership, delayed resolution, missed SLAs, and poor visibility into incident progress.

## 2. Proposed Solution

IncidentFlow is a centralized MERN stack application where employees report technical incidents, administrators triage and assign engineers, engineers investigate and resolve issues with notes, and reporters or administrators verify closure (or reopen with a reason).

## 3. Project Objectives

- Build a functional, maintainable full-stack MERN application.
- Solve a practical organizational IT support problem.
- Enforce secure authentication, role-based access control, and ownership scoping on the backend.
- Manage incident records, unique ticket keys (`INC-1001`), and SLA deadlines in MongoDB.
- Implement controlled incident lifecycle management with optimistic concurrency.
- Validate inputs and handle errors consistently across backend and frontend.
- Test major workflows thoroughly and document actual results honestly.
- Follow responsible AI-assisted development practices with transparent disclosure.

## 4. Target Users

- **Employees** — report incidents, edit/withdraw own `OPEN` incidents, comment, confirm closure, or reopen resolved reports.
- **Administrators** — view all incidents, triage priority/category, assign/reassign engineers, close/reopen resolved incidents, delete invalid records, monitor SLA and dashboard metrics.
- **IT Support Engineers** — view assigned incidents, start investigation, add technical comments, and resolve with resolution notes.

## 5. Incident Lifecycle

`OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`

Reopen path: `RESOLVED → IN_PROGRESS` (reporter or administrator, with a required reason).

## 6. SLA Targets

| Priority | Resolution Target |
|---|---|
| Critical | 4 hours |
| High | 24 hours |
| Medium | 72 hours |
| Low | 7 days (168 hours) |

## 7. Completed Milestones

1. Defined problem statement, roles, lifecycle rules, and MVP scope.
2. Refactored backend into readable, modular routes, controllers, services, middleware, models, and utils.
3. Implemented JWT authentication (HS256), bcrypt hashing (12 rounds), rate limiting, helmet, CORS allowlist, and RBAC + row-level scoping.
4. Added unique sequential ticket keys (`INC-1001`), priority-based SLA tracking, reopen/edit/delete workflows, and CSV export.
5. Modularized React + Vite frontend with debounced search, multi-filter sorting, confirmation modals, toast feedback, hash routing, and responsive layout.
6. Added 34 automated unit and HTTP API tests (`node --test` + `supertest`) and verified production build.
7. Updated README, project documentation, testing report, and interview guide.

## 8. Remaining Manual Items

- Whitelist current IP in MongoDB Atlas Network Access and execute live Atlas seeding & integration tests.
- Complete 3–5 genuine activities inside the **Code0 VS Code extension** and record them in [CODE0_EXPERIENCE.md](CODE0_EXPERIENCE.md).
- Plan and test a controlled upgrade from `mongoose` v8 to v9 to address reported driver advisories.
