import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-that-is-at-least-32-characters-long';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Incident } = await import('../src/models/Incident.js');

const originalFindById = User.findById;
const originalUserExists = User.exists;
const originalIncidentFindOne = Incident.findOne;

afterEach(() => {
  User.findById = originalFindById;
  User.exists = originalUserExists;
  Incident.findOne = originalIncidentFindOne;
});

function makeToken(userId, options = {}) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
    ...options,
  });
}

function stubUser(user) {
  User.findById = async (id) => (String(id) === String(user._id) ? user : null);
}

describe('HTTP API security, validation, and RBAC', () => {
  test('GET /api/health returns ok status and helmet security headers', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
  });

  test('CORS allows configured origin and blocks unknown origin', async () => {
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');

    const denied = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');
    assert.equal(denied.headers['access-control-allow-origin'], undefined);
  });

  test('unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'API endpoint not found');
  });

  test('malformed JSON body returns 400 JSON instead of 500', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad-json');
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Invalid JSON request body');
  });

  test('protected routes reject missing, non-Bearer, invalid, and expired tokens', async () => {
    const missing = await request(app).get('/api/incidents');
    assert.equal(missing.status, 401);

    const wrongScheme = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Token ${makeToken('507f1f77bcf86cd799439011')}`);
    assert.equal(wrongScheme.status, 401);

    const invalid = await request(app)
      .get('/api/incidents')
      .set('Authorization', 'Bearer not-a-real-jwt');
    assert.equal(invalid.status, 401);

    const expired = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${makeToken('507f1f77bcf86cd799439011', { expiresIn: -10 })}`);
    assert.equal(expired.status, 401);
    assert.match(expired.body.message, /expired/i);
  });

  test('POST /api/auth/register rejects invalid inputs and duplicate emails', async () => {
    const badName = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'a@example.test', password: 'Password123!' });
    assert.equal(badName.status, 400);

    const blankPass = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Aarav', email: 'a@example.test', password: '        ' });
    assert.equal(blankPass.status, 400);

    User.exists = async () => ({ _id: 'existing' });
    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Aarav Sharma', email: 'taken@example.test', password: 'Password123!' });
    assert.equal(duplicate.status, 409);
    assert.match(duplicate.body.message, /already exists/i);
  });

  test('RBAC blocks unauthorized role operations on the backend', async () => {
    const employee = { _id: '507f1f77bcf86cd799439011', id: '507f1f77bcf86cd799439011', name: 'Emp', role: 'employee' };
    stubUser(employee);
    const empToken = makeToken(employee.id);

    const engList = await request(app)
      .get('/api/users/engineers')
      .set('Authorization', `Bearer ${empToken}`);
    assert.equal(engList.status, 403);

    const empAssign = await request(app)
      .patch('/api/incidents/507f1f77bcf86cd799439099/assign')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ engineerId: '507f1f77bcf86cd799439022' });
    assert.equal(empAssign.status, 403);

    const admin = { _id: '507f1f77bcf86cd799439012', id: '507f1f77bcf86cd799439012', name: 'Adm', role: 'admin' };
    stubUser(admin);
    const adminCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${makeToken(admin.id)}`)
      .send({ title: 'Test', description: 'Long enough description', category: 'API', priority: 'High' });
    assert.equal(adminCreate.status, 403);

    const engineer = { _id: '507f1f77bcf86cd799439013', id: '507f1f77bcf86cd799439013', name: 'Eng', role: 'engineer' };
    stubUser(engineer);
    const engCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${makeToken(engineer.id)}`)
      .send({ title: 'Test', description: 'Long enough description', category: 'API', priority: 'High' });
    assert.equal(engCreate.status, 403);
  });

  test('incident list rejects invalid enum filters, sort values, and array query pollution', async () => {
    const admin = { _id: '507f1f77bcf86cd799439012', id: '507f1f77bcf86cd799439012', name: 'Adm', role: 'admin' };
    stubUser(admin);
    const token = makeToken(admin.id);

    const badStatus = await request(app)
      .get('/api/incidents?status=HACKED')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badStatus.status, 400);

    const pollutedStatus = await request(app)
      .get('/api/incidents?status=OPEN&status=CLOSED')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(pollutedStatus.status, 400);

    const badSort = await request(app)
      .get('/api/incidents?sort=dropTable')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badSort.status, 400);
  });

  test('rejects invalid ObjectId and invalid creation payloads', async () => {
    const employee = { _id: '507f1f77bcf86cd799439011', id: '507f1f77bcf86cd799439011', name: 'Emp', role: 'employee' };
    stubUser(employee);
    const token = makeToken(employee.id);

    const badId = await request(app)
      .get('/api/incidents/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badId.status, 400);

    const shortIncident = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Hi', description: 'Short', category: 'Website', priority: 'Medium' });
    assert.equal(shortIncident.status, 400);

    const objectInjection = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: { $ne: '' }, description: 'Valid description text', category: 'Website', priority: 'Medium' });
    assert.equal(objectInjection.status, 400);
  });
});
