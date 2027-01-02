import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { authMiddleware } from './auth';
import { errorHandler } from './error';

function mockRes() {
  const state: { statusCode: number; body: unknown; headersSent: boolean } = {
    statusCode: 200,
    body: null,
    headersSent: false,
  };
  const res: any = {
    get headersSent() {
      return state.headersSent;
    },
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      state.body = payload;
      state.headersSent = true;
      return res;
    },
  };
  return { res, state };
}

test('authMiddleware allows requests when AUTH_TOKEN is unset', () => {
  const prev = process.env.AUTH_TOKEN;
  delete process.env.AUTH_TOKEN;
  try {
    let called = false;
    const { res } = mockRes();
    authMiddleware({ path: '/transactions', headers: {}, query: {} } as any, res, () => {
      called = true;
    });
    assert.equal(called, true);
  } finally {
    if (prev !== undefined) process.env.AUTH_TOKEN = prev;
  }
});

test('authMiddleware enforces token except on /health', () => {
  const prev = process.env.AUTH_TOKEN;
  process.env.AUTH_TOKEN = 'secret-token';
  try {
    let healthPassed = false;
    authMiddleware({ path: '/health', headers: {}, query: {} } as any, mockRes().res, () => {
      healthPassed = true;
    });
    assert.equal(healthPassed, true);

    let bearerPassed = false;
    authMiddleware(
      { path: '/accounts', headers: { authorization: 'Bearer secret-token' }, query: {} } as any,
      mockRes().res,
      () => {
        bearerPassed = true;
      },
    );
    assert.equal(bearerPassed, true);

    let queryPassed = false;
    authMiddleware(
      { path: '/accounts', headers: {}, query: { token: 'secret-token' } } as any,
      mockRes().res,
      () => {
        queryPassed = true;
      },
    );
    assert.equal(queryPassed, true);

    const { res, state } = mockRes();
    let blockedCalled = false;
    authMiddleware({ path: '/accounts', headers: { authorization: 'Bearer wrong' }, query: {} } as any, res, () => {
      blockedCalled = true;
    });
    assert.equal(blockedCalled, false);
    assert.equal(state.statusCode, 401);
  } finally {
    if (prev === undefined) delete process.env.AUTH_TOKEN;
    else process.env.AUTH_TOKEN = prev;
  }
});

test('errorHandler maps ZodError to 400 and generic Error to 500', () => {
  const zodResult = z.object({ name: z.string().min(1, 'Name required') }).safeParse({ name: '' });
  assert.equal(zodResult.success, false);

  const zMock = mockRes();
  errorHandler(zodResult.error, {} as any, zMock.res, () => {});
  assert.equal(zMock.state.statusCode, 400);
  assert.deepEqual(zMock.state.body, { error: 'Name required' });

  const gMock = mockRes();
  errorHandler(new Error('db exploded'), {} as any, gMock.res, () => {});
  assert.equal(gMock.state.statusCode, 500);
  assert.deepEqual(gMock.state.body, { error: 'Internal server error' });

  const sentMock = mockRes();
  sentMock.state.headersSent = true;
  errorHandler(new Error('late error'), {} as any, sentMock.res, () => {});
  assert.equal(sentMock.state.statusCode, 200);
  assert.equal(sentMock.state.body, null);
});
