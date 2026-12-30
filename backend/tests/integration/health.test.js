import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/v1/health returns service health information', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.success, true);
  assert.equal(payload.data.version, 'v1');
  assert.equal(payload.data.service, 'ulk-hostel-backend');
  assert.ok(payload.data.checks.api);
  assert.ok(payload.data.checks.database.status);
});

test('GET /api/v1/unknown returns a structured 404', async () => {
  const response = await fetch(`${baseUrl}/api/v1/unknown`);
  const payload = await response.json();

  assert.equal(response.status, 404);
  assert.equal(payload.success, false);
  assert.equal(payload.error.code, 'ROUTE_NOT_FOUND');
});
