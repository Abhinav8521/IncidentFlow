
# IncidentFlow — Testing Report

## Testing Objective

Verify application functionality, authentication,
authorization, database operations and incident lifecycle
management.

## Testing Environment

- Frontend: React and Vite
- Backend: Node.js and Express.js
- Database: MongoDB Atlas
- Browser: Google Chrome
- API Testing: Postman (if used)

## Functional Test Cases

| ID | Test Case | Expected Result | Result |
|---|---|---|---|
| TC01 | Valid login | Dashboard displayed | Pass |
| TC02 | Invalid login | Invalid credentials message | Pass |
| TC03 | Employee registration | Account created | Pending |
| TC04 | Create incident | Incident stored in MongoDB | Pending |
| TC05 | Assign engineer | Status becomes Assigned | Pending |
| TC06 | Start investigation | Status becomes In Progress | Pending |
| TC07 | Resolve incident | Status becomes Resolved | Pending |
| TC08 | Close incident | Status becomes Closed | Pending |
| TC09 | Invalid status transition | Request rejected | Pending |
| TC10 | Unauthorized access | Access denied | Pending |
| TC11 | Incident search | Matching incidents displayed | Pending |
| TC12 | Priority filtering | Correct incidents displayed | Pending |
| TC13 | Dashboard statistics | Correct database counts | Pass |
| TC14 | Empty incident form | Validation error | Pending |
| TC15 | Add incident comment | Comment stored and displayed | Pending |

## Database Testing

MongoDB Atlas connectivity was established.

Demo users and 25 sample incidents were added to the
database.

The engineer dashboard displayed 21 assigned incidents,
with unassigned incidents excluded.

## Issues Encountered During Development

### Issue 1: MongoDB TLS Connection Error

Problem:
The backend encountered a MongoServerSelectionError
while connecting to MongoDB Atlas.

Troubleshooting:
Reviewed MongoDB network access configuration and
connection settings.

Outcome:
The application subsequently connected to the database
and authentication requests were processed.

### Issue 2: Invalid Login Credentials

Problem:
The login page displayed an invalid credentials message.

Troubleshooting:
Reviewed demo account configuration and database seeding.

Outcome:
Successful engineer login was verified.

### Issue 3: Empty Dashboard

Problem:
The engineer dashboard initially contained no incidents.

Solution:
Created a demo incident seeding script with realistic
categories, priorities, statuses and user references.

Outcome:
The engineer dashboard displayed 21 assigned incidents.

## Automated Testing

Run the following command inside the backend directory:

npm test

Record the actual test results after execution.

## Conclusion

Core connectivity and engineer login have been verified.
Remaining test cases must be completed before submission.
