import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { getAvailableActions, transitionAllowed } from '../src/services/workflow.js';

describe('incident workflow transitions', () => {
  test('assigned engineer can start investigation', () => {
    assert.equal(transitionAllowed('ASSIGNED', 'IN_PROGRESS', 'engineer', false, true), true);
  });

  test('unassigned engineer cannot start another engineer incident', () => {
    assert.equal(transitionAllowed('ASSIGNED', 'IN_PROGRESS', 'engineer', false, false), false);
  });

  test('admin and employee cannot start investigation', () => {
    assert.equal(transitionAllowed('ASSIGNED', 'IN_PROGRESS', 'admin', false, false), false);
    assert.equal(transitionAllowed('ASSIGNED', 'IN_PROGRESS', 'employee', true, false), false);
  });

  test('cannot skip lifecycle stages', () => {
    assert.equal(transitionAllowed('OPEN', 'RESOLVED', 'engineer', false, true, 'fixed'), false);
    assert.equal(transitionAllowed('OPEN', 'CLOSED', 'admin', false, false), false);
    assert.equal(transitionAllowed('ASSIGNED', 'RESOLVED', 'engineer', false, true, 'fixed'), false);
  });

  test('resolution requires non-empty notes', () => {
    assert.equal(transitionAllowed('IN_PROGRESS', 'RESOLVED', 'engineer', false, true, ''), false);
    assert.equal(transitionAllowed('IN_PROGRESS', 'RESOLVED', 'engineer', false, true, '   '), false);
    assert.equal(
      transitionAllowed('IN_PROGRESS', 'RESOLVED', 'engineer', false, true, 'Restarted service and verified HTTP 200.'),
      true
    );
  });

  test('reporter and admin can close a resolved incident', () => {
    assert.equal(transitionAllowed('RESOLVED', 'CLOSED', 'employee', true, false), true);
    assert.equal(transitionAllowed('RESOLVED', 'CLOSED', 'admin', false, false), true);
  });

  test('non-owner employee and engineer cannot close a resolved incident', () => {
    assert.equal(transitionAllowed('RESOLVED', 'CLOSED', 'employee', false, false), false);
    assert.equal(transitionAllowed('RESOLVED', 'CLOSED', 'engineer', false, true), false);
  });

  test('reporter and admin can reopen a resolved incident only with a reason', () => {
    assert.equal(transitionAllowed('RESOLVED', 'IN_PROGRESS', 'employee', true, false, ''), false);
    assert.equal(transitionAllowed('RESOLVED', 'IN_PROGRESS', 'admin', false, false, '   '), false);
    assert.equal(
      transitionAllowed('RESOLVED', 'IN_PROGRESS', 'employee', true, false, 'Issue still reproduces on Safari'),
      true
    );
    assert.equal(
      transitionAllowed('RESOLVED', 'IN_PROGRESS', 'admin', false, false, 'Customer confirmed outage resumed'),
      true
    );
    assert.equal(
      transitionAllowed('RESOLVED', 'IN_PROGRESS', 'engineer', false, true, 'Reopening myself'),
      false
    );
  });

  test('closed is terminal for every role', () => {
    assert.equal(transitionAllowed('CLOSED', 'OPEN', 'admin', false, false, 'reopen'), false);
    assert.equal(transitionAllowed('CLOSED', 'IN_PROGRESS', 'admin', false, false, 'reopen'), false);
    assert.equal(transitionAllowed('CLOSED', 'RESOLVED', 'employee', true, false, 'reopen'), false);
  });
});

describe('getAvailableActions', () => {
  const baseIncident = {
    status: 'OPEN',
    reportedBy: 'emp-1',
    assignedTo: null,
  };

  test('employee owner can edit, delete, and comment on OPEN incident', () => {
    const actions = getAvailableActions(baseIncident, { id: 'emp-1', role: 'employee' });
    assert.equal(actions.canEdit, true);
    assert.equal(actions.canDelete, true);
    assert.equal(actions.canComment, true);
    assert.equal(actions.canAssign, false);
  });

  test('employee cannot edit or delete after assignment', () => {
    const assigned = { ...baseIncident, status: 'ASSIGNED', assignedTo: 'eng-1' };
    const actions = getAvailableActions(assigned, { id: 'emp-1', role: 'employee' });
    assert.equal(actions.canEdit, false);
    assert.equal(actions.canDelete, false);
  });

  test('admin can assign OPEN incident and close/reopen RESOLVED incident', () => {
    const openActions = getAvailableActions(baseIncident, { id: 'adm-1', role: 'admin' });
    assert.equal(openActions.canAssign, true);
    assert.equal(openActions.canEdit, true);
    assert.equal(openActions.canDelete, true);

    const resolvedActions = getAvailableActions(
      { ...baseIncident, status: 'RESOLVED', assignedTo: 'eng-1' },
      { id: 'adm-1', role: 'admin' }
    );
    assert.equal(resolvedActions.canClose, true);
    assert.equal(resolvedActions.canReopen, true);
    assert.equal(resolvedActions.canAssign, false);
  });

  test('comments are locked when incident is CLOSED', () => {
    const closedActions = getAvailableActions(
      { ...baseIncident, status: 'CLOSED', assignedTo: 'eng-1' },
      { id: 'adm-1', role: 'admin' }
    );
    assert.equal(closedActions.canComment, false);
    assert.equal(closedActions.canEdit, false);
  });
});
