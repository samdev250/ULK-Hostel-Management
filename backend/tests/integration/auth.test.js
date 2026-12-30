import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('POST /api/v1/auth/register rejects invalid payloads', async () => {
  const response = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', password: 'short', fullName: 'A' }),
  });
  const payload = await response.json();

  assert.equal(response.status, 400);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, 'VALIDATION_ERROR');
});

test('GET /api/v1/auth/me requires a bearer token', async () => {
  const response = await fetch(`${baseUrl}/auth/me`);
  const payload = await response.json();

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, 'UNAUTHENTICATED');
});

test('GET /api/v1/auth/me rejects malformed authorization headers', async () => {
  const response = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: 'Basic abc123' },
  });
  const payload = await response.json();

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, 'UNAUTHENTICATED');
});
