import test from 'node:test';
import assert from 'node:assert/strict';
import { sendSuccess, sendError, AppError } from '../../src/utils/response.js';

function createMockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('sendSuccess returns a consistent success envelope', () => {
  const res = createMockResponse();
  sendSuccess(res, { ok: true }, 'Created', 201, { page: 1 });

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, {
    success: true,
    message: 'Created',
    data: { ok: true },
    meta: { page: 1 },
  });
});

test('sendError returns a consistent error envelope', () => {
  const res = createMockResponse();
  sendError(res, 403, 'Forbidden', undefined, 'FORBIDDEN');

  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, {
    success: false,
    error: { message: 'Forbidden', code: 'FORBIDDEN' },
  });
});

test('AppError carries status code and code', () => {
  const error = new AppError(404, 'Missing', undefined, 'NOT_FOUND');
  assert.equal(error.statusCode, 404);
  assert.equal(error.code, 'NOT_FOUND');
});
