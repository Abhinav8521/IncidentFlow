import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { calculateDueAt, evaluateSla, getSlaTargetHours } from '../src/services/sla.js';

const HOUR = 3600 * 1000;

describe('SLA calculation and evaluation', () => {
  test('maps priorities to expected SLA hours', () => {
    assert.equal(getSlaTargetHours('Critical'), 4);
    assert.equal(getSlaTargetHours('High'), 24);
    assert.equal(getSlaTargetHours('Medium'), 72);
    assert.equal(getSlaTargetHours('Low'), 168);
  });

  test('calculates dueAt relative to createdAt', () => {
    const created = new Date('2026-12-01T10:00:00.000Z');
    const due = calculateDueAt('Critical', created);
    assert.equal(due.toISOString(), '2026-12-01T14:00:00.000Z');
  });

  test('flags active incident as ON_TRACK when plenty of time remains', () => {
    const created = new Date('2026-12-01T00:00:00.000Z');
    const now = new Date(created.getTime() + 2 * HOUR);
    const result = evaluateSla(
      { priority: 'High', status: 'IN_PROGRESS', createdAt: created },
      now
    );
    assert.equal(result.state, 'ON_TRACK');
    assert.equal(result.isBreached, false);
    assert.equal(result.remainingHours, 22);
  });

  test('flags active incident as AT_RISK within final 25% of SLA window', () => {
    const created = new Date('2026-12-01T00:00:00.000Z');
    const now = new Date(created.getTime() + 3.5 * HOUR);
    const result = evaluateSla(
      { priority: 'Critical', status: 'ASSIGNED', createdAt: created },
      now
    );
    assert.equal(result.state, 'AT_RISK');
    assert.equal(result.isBreached, false);
  });

  test('flags active incident as BREACHED after dueAt has passed', () => {
    const created = new Date('2026-12-01T00:00:00.000Z');
    const now = new Date(created.getTime() + 6 * HOUR);
    const result = evaluateSla(
      { priority: 'Critical', status: 'IN_PROGRESS', createdAt: created },
      now
    );
    assert.equal(result.state, 'BREACHED');
    assert.equal(result.isBreached, true);
    assert.equal(result.remainingHours, -2);
  });

  test('flags resolved incident as MET or MISSED based on resolvedAt', () => {
    const created = new Date('2026-12-01T00:00:00.000Z');
    const dueAt = new Date(created.getTime() + 4 * HOUR);

    const met = evaluateSla({
      priority: 'Critical',
      status: 'RESOLVED',
      createdAt: created,
      dueAt,
      resolvedAt: new Date(created.getTime() + 3 * HOUR),
    });
    assert.equal(met.state, 'MET');
    assert.equal(met.isBreached, false);

    const missed = evaluateSla({
      priority: 'Critical',
      status: 'CLOSED',
      createdAt: created,
      dueAt,
      resolvedAt: new Date(created.getTime() + 5 * HOUR),
    });
    assert.equal(missed.state, 'MISSED');
    assert.equal(missed.isBreached, true);
  });
});
