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

test('GET /api/v1/public/splash is public and returns the structured splash payload', async () => {
  const response = await fetch(`${baseUrl}/public/splash`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.success, true);
  assert.ok(payload.data.generatedAt);
  assert.ok(['ok', 'degraded'].includes(payload.data.status));
  assert.ok(payload.data.health);
  assert.ok(Array.isArray(payload.data.hostels));
  assert.ok(Array.isArray(payload.data.upcomingPeriods));
  assert.ok(Array.isArray(payload.data.filters.genderPolicies));
  assert.ok(Array.isArray(payload.data.filters.campusZones));
  assert.equal(typeof payload.data.stats.hostels, 'number');
  assert.equal(typeof payload.data.stats.availableBeds, 'number');
});
