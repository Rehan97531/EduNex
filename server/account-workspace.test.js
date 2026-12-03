import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import express from 'express';
import mongoose from 'mongoose';
import { auth, identity, passwordHash } from './auth.js';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';

test('explicit sign-in opens the authorized workspace and preserves linked instructor accounts', async t => {
  const previousDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'true';
  const mongo = await createIsolatedMongo();
  await mongoose.connect(mongo.uri);
  const app = express();
  app.use(express.json(), identity);
  app.use('/auth', auth);
  app.use((error, req, res, next) => res.status(error.status || 500).json({ error: error.message }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    if (previousDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = previousDemo;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    await mongo.close();
  });
  const db = mongoose.connection.db;
  const root = 'http://127.0.0.1:' + server.address().port + '/auth';
  const password = 'Workspace-fixture-password';
  const hash = await passwordHash(password);
  const account = (_id, role, extras = {}) => ({ _id, role, email: _id + '@edunex.test', password: hash,
    verified: true, status: 'active', ...extras });
  await db.collection('users').insertMany([
    account('student', 'student'),
    account('instructor', 'instructor'),
    account('admin', 'admin'),
    account('subscriber', 'student'),
    account('linked-studio', 'instructor', { demoAccount: true, demoSubscription: true, verified: false,
      subscriptionLoginId: 'subscriber', simulatedSubscription: { months: 1, createdAt: new Date() } }),
  ]);

  const login = (name, workspace) => fetch(root + '/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@edunex.test', password, workspace }) });
  for (const role of ['student', 'instructor', 'admin']) {
    const response = await login(role, role);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user._id, role);
  }
  for (const [account, workspace] of [['student', 'admin'], ['student', 'instructor'], ['instructor', 'student'], ['admin', 'student'], ['admin', 'instructor']]) {
    const rejected = await login(account, workspace);
    assert.equal(rejected.status, 403);
    assert.equal(rejected.headers.get('set-cookie'), null);
  }
  assert.equal((await login('student', { role: 'admin' })).status, 400);
  const linked = await login('subscriber', 'instructor');
  assert.equal(linked.status, 200);
  assert.equal((await linked.json()).user._id, 'linked-studio');
  const cookie = linked.headers.get('set-cookie').split(';')[0];
  assert.equal((await (await fetch(root + '/me', { headers: { cookie } })).json()).user._id, 'linked-studio');
  assert.equal((await (await login('subscriber', 'student')).json()).user._id, 'subscriber');
  assert.equal((await (await login('subscriber')).json()).user._id, 'linked-studio');
  await db.collection('users').updateOne({ _id: 'linked-studio' }, { $set: { 'simulatedSubscription.createdAt': new Date(0) } });
  assert.equal((await login('subscriber', 'instructor')).status, 403);
  assert.equal((await (await login('subscriber', 'student')).json()).user._id, 'subscriber');

  process.env.DEMO_MODE = 'false';
  assert.equal((await login('admin', 'admin')).status, 200);
  assert.equal((await login('instructor', 'instructor')).status, 200);
  assert.equal((await login('student', 'student')).status, 200);
  assert.equal((await login('subscriber', 'instructor')).status, 403);
});
