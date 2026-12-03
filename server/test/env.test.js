const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEnvironment } = require('../config/env');
const base = { MONGO_URI:'mongodb://localhost/test', JWT_SECRET:'a'.repeat(48), SESSION_SECRET:'b'.repeat(48), CLIENT_URL:'http://localhost:5173', GOOGLE_CLIENT_ID:'id', GOOGLE_CLIENT_SECRET:'secret', GOOGLE_CALLBACK_URL:'http://localhost:5000/api/auth/google/callback', ADMIN_EMAIL:'admin@example.com' };
function runWithEnv(values, callback) {
  const keys = [...new Set([...Object.keys(base), 'NODE_ENV'])];
  const old = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, values);
  try { callback(); } finally { for (const key of keys) { if (old[key] === undefined) delete process.env[key]; else process.env[key] = old[key]; } }
}
test('accepts valid development environment', () => runWithEnv({ ...base, NODE_ENV:'development' }, () => assert.doesNotThrow(validateEnvironment)));
test('rejects weak secrets', () => runWithEnv({ ...base, JWT_SECRET:'short' }, () => assert.throws(validateEnvironment, /JWT_SECRET must contain at least 32 characters/)));
test('requires HTTPS in production', () => runWithEnv({ ...base, NODE_ENV:'production' }, () => assert.throws(validateEnvironment, /must use HTTPS in production/)));
