const test = require('node:test');
const assert = require('node:assert/strict');
const authController = require('../src/controllers/authController');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, val, opts) {
      this.cookies[name] = { val, opts };
      return this;
    },
    clearCookie(name) {
      delete this.cookies[name];
      return this;
    },
  };
  return res;
};

test('Auth Controller: blocks self-assigning admin role during registration', async () => {
  const req = {
    body: {
      name: 'Test User',
      email: 'hacker@menged.et',
      password: 'Password123',
      role: 'admin',
    },
  };
  const res = createMockRes();
  let nextCalled = false;

  await authController.register(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /cannot be self-assigned/i);
});

test('Auth Controller: requires organization_name for opportunity_provider registration', async () => {
  const req = {
    body: {
      name: 'Partner User',
      email: 'partner@menged.et',
      password: 'Password123',
      role: 'opportunity_provider',
      organization_name: '',
    },
  };
  const res = createMockRes();

  await authController.register(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.some((e) => /Organization name is required/i.test(e)));
});

test('Auth Controller: logout clears cookie and returns 200', () => {
  const res = createMockRes();
  res.cookies.menged_token = { val: 'abc' };
  authController.logout({}, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.cookies.menged_token, undefined);
});
