# AI-Assisted Development Experience — Code0

## Overview

Frigga Cloud Labs requires genuine use of the **Code0 VS Code extension** for 3–5 development activities.

This file intentionally does **not** fabricate Code0 usage or misrepresent assistance from other tools as Code0 output. Every activity below remains marked `Pending` until you run it yourself in VS Code with the Code0 extension, review its output, and fill in your real observations.

---

## Activity 1: Architecture & Modularity Review

- **Status:** Pending (perform manually in VS Code with Code0)
- **Suggested file(s) to open:** `backend/src/app.js`, `backend/src/controllers/incidents.js`
- **Suggested prompt to run in Code0:**
  > "Review `backend/src/app.js` and `backend/src/controllers/incidents.js` for separation of concerns, RESTful design, and unnecessary database round-trips. Suggest 3 concrete improvements suitable for a small MERN application."
- **Suggestions received:** *(fill in from Code0)*
- **Independent review / verification:** *(explain what you checked yourself)*
- **Accepted / modified / rejected:** *(list what you changed or kept)*
- **Final outcome:** *(summarize result and test verification)*

## Activity 2: Authentication, JWT & RBAC Security Audit

- **Status:** Pending (perform manually in VS Code with Code0)
- **Suggested file(s) to open:** `backend/src/middleware/auth.js`, `backend/src/controllers/auth.js`
- **Suggested prompt to run in Code0:**
  > "Audit `auth.js` and `controllers/auth.js` for JWT verification issues, password validation edge cases, mass assignment, and role-based access control risks."
- **Suggestions received:** *(fill in from Code0)*
- **Independent review / verification:** *(explain what you checked yourself)*
- **Accepted / modified / rejected:** *(list what you changed or kept)*
- **Final outcome:** *(summarize result and test verification)*

## Activity 3: Incident Lifecycle & Concurrency Review

- **Status:** Pending (perform manually in VS Code with Code0)
- **Suggested file(s) to open:** `backend/src/services/workflow.js`, `backend/src/services/sla.js`
- **Suggested prompt to run in Code0:**
  > "Review the incident status transition rules and SLA evaluation logic. Are there any edge cases for reopening resolved incidents, closing incidents, or missing timestamps?"
- **Suggestions received:** *(fill in from Code0)*
- **Independent review / verification:** *(explain what you checked yourself)*
- **Accepted / modified / rejected:** *(list what you changed or kept)*
- **Final outcome:** *(summarize result and test verification)*

## Activity 4: React Component State & UX Review

- **Status:** Pending (perform manually in VS Code with Code0)
- **Suggested file(s) to open:** `frontend/src/App.jsx`, `frontend/src/components/IncidentDetailView.jsx`
- **Suggested prompt to run in Code0:**
  > "Review `App.jsx` and `IncidentDetailView.jsx` for React hook dependency issues, stale state risks, accessibility gaps, and unnecessary API calls."
- **Suggestions received:** *(fill in from Code0)*
- **Independent review / verification:** *(explain what you checked yourself)*
- **Accepted / modified / rejected:** *(list what you changed or kept)*
- **Final outcome:** *(summarize result and test verification)*

## Activity 5: Test Coverage Improvement

- **Status:** Pending (perform manually in VS Code with Code0)
- **Suggested file(s) to open:** `backend/tests/workflow.test.js`, `backend/tests/api.test.js`
- **Suggested prompt to run in Code0:**
  > "Suggest 3 additional high-value edge-case tests for `workflow.test.js` or `api.test.js` using Node's built-in test runner (`node --test`)."
- **Suggestions received:** *(fill in from Code0)*
- **Independent review / verification:** *(run `npm test` and verify results)*
- **Accepted / modified / rejected:** *(list which tests you added)*
- **Final outcome:** *(record updated pass/fail counts)*

---

## Responsible AI Usage & Disclosure

- **Other AI assistance:** Earlier scaffolding, CSS styling, refactoring, test generation, and documentation review used general AI coding assistants (ChatGPT during initial build, and Antigravity during the technical audit enhancement).
- **Independent verification:** All code changes, automated tests (`npm test`), and builds (`npm run build`) are verified directly rather than accepted blindly.
- **Code0 distinction:** Only activities actually performed inside the Code0 VS Code extension should be changed from `Pending` to `Completed` above.
