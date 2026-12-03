import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import express from 'express';
import mongoose from 'mongoose';
import { capabilitiesFor } from './tenancy/policy.js';
import { resolveTenantContext, requirePermission, requireTenantContext } from './tenancy/context.js';
import { resolvePlatformContext, requirePlatformPermission } from './tenancy/platform-policy.js';
import { createTenantRepository } from './tenancy/repository.js';
import { requireCourseReference } from './tenancy/references.js';
import { tenantSchema, membershipSchema, platformGrantSchema } from './tenancy/models.js';

const clock = () => new Date('2026-11-24T12:00:00Z');
const user = (id, role = 'instructor') => ({ _id: id, role, status: 'active', verified: true });
const member = (userId, tenantId, role = 'owner', extra = {}) => ({
  _id: userId + '-' + tenantId, userId, tenantId, role, status: 'active',
  assignedCourseIds: [], permissions: [], revision: 1, ...extra,
});
const context = (u = user('a'), m = member('a', 'A'), tenant = { _id: 'A', ownerUserId: 'a', status: 'active' }) =>
  resolveTenantContext({ user: u, tenantId: tenant._id, loadTenant: async () => tenant,
    loadMembership: async () => m, clock });
const code = status => error => error.status === status;
const grant = (extra = {}) => ({
  _id: 'grant-P', userId: 'p', permissions: ['platform.overview.read'],
  status: 'active', revision: 1, approvalId: 'approval-P', approvedBy: 'operator-other',
  approvedAt: '2026-11-23T00:00:00Z', startsAt: '2026-11-24T00:00:00Z',
  expiresAt: '2026-11-25T00:00:00Z', ...extra,
});
const platform = (record = grant(), u = user('p', 'student')) =>
  resolvePlatformContext({ user: u, grantId: 'grant-P', loadGrant: async () => record, clock });

function matches(record, query) {
  return Object.entries(query).every(([k, v]) => {
    if (k === '$and') return v.every(part => matches(record, part));
    if (v && typeof v === 'object' && '$in' in v) return v.$in.includes(record[k]);
    return record[k] === v;
  });
}
function memory(initial = []) {
  const rows = structuredClone(initial), calls = [];
  return {
    rows, calls,
    async findOne(q, opts) {
      calls.push(['findOne', structuredClone(q), opts]);
      return structuredClone(rows.find(row => matches(row, q)) ?? null);
    },
    find(q, opts) {
      calls.push(['find', structuredClone(q), opts]);
      let offset = 0, size = 20;
      const cursor = { sort() { return cursor; }, skip(n) { offset = n; return cursor; },
        limit(n) { size = n; return cursor; },
        async toArray() { return structuredClone(rows.filter(row => matches(row, q))
          .sort((a, b) => a._id.localeCompare(b._id)).slice(offset, offset + size)); } };
      return cursor;
    },
    async countDocuments(q, opts) {
      calls.push(['countDocuments', structuredClone(q), opts]);
      return rows.filter(row => matches(row, q)).length;
    },
    async insertOne(doc, opts) {
      calls.push(['insertOne', structuredClone(doc), opts]);
      if (rows.some(row => row._id === doc._id)) { const error = new Error('duplicate'); error.code = 11000; throw error; }
      rows.push(structuredClone(doc)); return { insertedId: doc._id };
    },
    async updateOne(q, patch, opts) {
      calls.push(['updateOne', structuredClone(q), opts]);
      const row = rows.find(row => matches(row, q));
      if (row) Object.assign(row, structuredClone(patch.$set));
      return { matchedCount: row ? 1 : 0, modifiedCount: row ? 1 : 0 };
    },
    async deleteOne(q, opts) {
      calls.push(['deleteOne', structuredClone(q), opts]);
      const index = rows.findIndex(row => matches(row, q));
      if (index >= 0) rows.splice(index, 1);
      return { deletedCount: index >= 0 ? 1 : 0 };
    },
  };
}
function data() {
  const courses = memory([
    { _id: 'course-A', tenantId: 'A', status: 'draft', title: 'A course',
      sections: [{ _id: 's-A', lessons: [{ _id: 'lesson-A' }] }] },
    { _id: 'course-A2', tenantId: 'A', status: 'draft', title: 'Other A course', sections: [] },
    { _id: 'course-B', tenantId: 'B', status: 'draft', title: 'Private B course',
      sections: [{ _id: 's-B', lessons: [{ _id: 'lesson-B' }] }] },
    { _id: 'legacy', status: 'published', title: 'Unmapped legacy' },
  ]);
  const result = { courses };
  for (const resource of ['assets', 'orders', 'enrollments', 'practiceAttempts', 'courseVideoAssignments'])
    result[resource] = memory([
      { _id: resource + '-A', tenantId: 'A', courseId: 'course-A', lessonId: 'lesson-A' },
      { _id: resource + '-B', tenantId: 'B', courseId: 'course-B', lessonId: 'lesson-B' },
    ]);
  return result;
}
const repo = (ctx, collections, resource = 'courses', session) =>
  createTenantRepository({ context: ctx, collections, resource, session });

test('membership authority is immutable, provenance-checked and independent of global role', async () => {
  const m = member('a', 'A'), ctx = await context(user('a', 'student'), m);
  assert.equal(ctx.role, 'owner');
  assert.equal(ctx.userId, 'a');
  assert.equal(Object.isFrozen(ctx), true);
  assert.equal(Object.isFrozen(ctx.permissions), true);
  assert.equal(Object.isFrozen(ctx.assignedCourseIds), true);
  m.permissions.push('platform.overview.read');
  m.assignedCourseIds.push('course-B');
  assert.equal(ctx.permissions.includes('platform.overview.read'), false);
  assert.deepEqual(ctx.assignedCourseIds, []);
  assert.throws(() => { ctx.tenantId = 'B'; }, TypeError);
  assert.throws(() => ctx.permissions.push('x'), TypeError);
  assert.throws(() => requireTenantContext({ ...ctx }), code(403));
  assert.throws(() => requireTenantContext(structuredClone(ctx)), code(403));
  assert.throws(() => requireTenantContext(null), code(403));
  assert.throws(() => requirePermission(ctx, 'platform.overview.read'), code(403));
});

test('contexts reject unauthenticated, unverified, foreign, inactive and malformed memberships', async () => {
  await assert.rejects(context(null), code(401));
  await assert.rejects(context({ ...user('a'), verified: false }), code(401));
  await assert.rejects(context({ ...user('a'), status: 'suspended' }), code(401));
  await assert.rejects(context(user('a'), null), code(403));
  await assert.rejects(context(user('a'), member('a', 'A'), { _id: 'A', ownerUserId: 'different-owner', status: 'active' }), code(403));
  for (const change of [
    { userId: 'b' }, { tenantId: 'B' }, { role: 'super-admin' }, { status: 'revoked' },
    { revision: -1 }, { revision: 1.5 }, { revokedAt: clock() },
    { expiresAt: clock() }, { expiresAt: 'invalid' }, { assignedCourseIds: ['bad.id'] },
    { permissions: ['platform.overview.read'] },
  ]) await assert.rejects(context(user('a'), member('a', 'A', 'owner', change)), error => [400, 403].includes(error.status));
  await assert.rejects(context(user('a'), member('a', 'A'), { _id: 'A', status: 'suspended' }), code(403));
  await assert.rejects(resolveTenantContext({
    user: user('a'), tenantId: 'A', loadTenant: async () => ({ _id: 'B', ownerUserId: 'b', status: 'active' }),
    loadMembership: async () => member('a', 'A'), clock,
  }), code(403));
});

test('revocation is observed on next resolution; no global administrator membership bypass', async () => {
  const m = member('a', 'A');
  const loaders = { user: user('a', 'admin'), tenantId: 'A',
    loadTenant: async () => ({ _id: 'A', ownerUserId: 'a', status: 'active' }), loadMembership: async () => m, clock };
  await resolveTenantContext(loaders);
  m.status = 'revoked';
  await assert.rejects(resolveTenantContext(loaders), code(403));
  await assert.rejects(context(user('admin', 'admin'), member('a', 'A')), code(403));
});

test('academy permission ceilings prevent delegated student/platform escalation', () => {
  assert.deepEqual(capabilitiesFor('student'), ['academy.read']);
  assert.throws(() => capabilitiesFor('student', ['courses.update']), code(403));
  assert.throws(() => capabilitiesFor('assistant', ['sales.read']), code(403));
  assert.throws(() => capabilitiesFor('instructor', ['academy.members.manage']), code(403));
  assert.throws(() => capabilitiesFor('owner', ['platform.grants.manage']), code(403));
  assert.equal(capabilitiesFor('instructor').includes('courses.publish'), false);
  assert.equal(capabilitiesFor('instructor', ['courses.publish']).includes('courses.publish'), true);
});

test('platform permission requires explicit audited named grant, not admin/academy role', async () => {
  const ctx = await platform();
  requirePlatformPermission(ctx, 'platform.overview.read');
  assert.equal(Object.isFrozen(ctx.permissions), true);
  assert.throws(() => requirePlatformPermission(ctx, 'platform.grants.manage'), code(403));
  assert.throws(() => requirePlatformPermission({ ...ctx }, 'platform.overview.read'), code(403));
  assert.throws(() => requirePlatformPermission(awaitableFake(), 'platform.overview.read'), code(403));
  const tenant = await context(user('a', 'admin'));
  assert.throws(() => requirePlatformPermission(tenant, 'platform.overview.read'), code(403));
  await assert.rejects(platform(null, user('p', 'admin')), code(403));
  for (const change of [
    { userId: 'other' }, { status: 'revoked' }, { revokedAt: clock() }, { revision: -1 },
    { approvedBy: 'p' }, { approvalId: '' }, { approvedAt: 'invalid' },
    { startsAt: '2026-11-25T00:00:00Z' }, { expiresAt: clock() },
    { approvedAt: '2026-11-24T01:00:00Z' }, { permissions: ['courses.read'] },
    { permissions: [] },
  ]) await assert.rejects(platform(grant(change)), error => [400, 403].includes(error.status));
  function awaitableFake() { return Object.freeze({ kind: 'platform', permissions: ['platform.overview.read'] }); }
});

test('tenant reads/counts never expose another academy or unmapped legacy record', async () => {
  const collections = data(), a = repo(await context(), collections);
  const b = repo(await context(user('b'), member('b', 'B'), { _id: 'B', ownerUserId: 'b', status: 'active' }), collections);
  assert.deepEqual((await a.find()).map(v => v._id), ['course-A', 'course-A2']);
  assert.equal(await a.count(), 2);
  assert.equal(await a.findOne({ _id: 'course-B' }), null);
  assert.equal(await a.findOne({ _id: 'legacy' }), null);
  assert.deepEqual((await b.find()).map(v => v._id), ['course-B']);
  assert.equal(await b.count(), 1);
  assert.equal(await b.findOne({ _id: 'course-A' }), null);
  assert.deepEqual((await a.find({ page: 2, pageSize: 1 })).map(v => v._id), ['course-A2']);
});

test('course-dependent students, sales, assets, attempts and video reads validate parent ownership', async () => {
  const collections = data(), ctx = await context();
  for (const resource of ['assets', 'orders', 'enrollments', 'practiceAttempts', 'courseVideoAssignments']) {
    const r = repo(ctx, collections, resource);
    assert.equal((await r.find({ filter: { courseId: 'course-A' } })).length, 1);
    assert.equal(await r.count({ courseId: 'course-A' }), 1);
    assert.equal(await r.findOne({ _id: resource + '-B', courseId: 'course-A' }), null);
    await assert.rejects(r.find({ filter: { courseId: 'course-B' } }), code(404));
    await assert.rejects(r.count({ courseId: 'course-B' }), code(404));
    await assert.rejects(r.find(), code(400)); // No unrestricted child collection scan.
  }
});

test('instructor/assistant access remains assigned-course scoped, including delegated edits', async () => {
  const collections = data(), m = member('teacher', 'A', 'instructor', {
    assignedCourseIds: ['course-A'], permissions: ['courses.update'],
  });
  const ctx = await context(user('teacher'), m), r = repo(ctx, collections);
  assert.deepEqual((await r.find()).map(v => v._id), ['course-A']);
  assert.equal(await r.count(), 1);
  assert.equal(await r.findOne({ _id: 'course-A2' }), null);
  assert.equal((await r.update({ _id: 'course-A' }, { title: 'Revised' })).modifiedCount, 1);
  await assert.rejects(r.update({ _id: 'course-A2' }, { title: 'Forbidden' }), code(404));
  await assert.rejects(r.update({ _id: 'course-A' }, { status: 'published' }), code(403));
  await assert.rejects(r.remove({ _id: 'course-A' }), code(403));
  await assert.rejects(r.insert({ _id: 'new', title: 'No', status: 'draft' }), code(403));
  await assert.rejects(repo(ctx, collections, 'orders').find({ filter: { courseId: 'course-A' } }), code(403));
  await assert.rejects(requireCourseReference(ctx, collections.courses, 'course-A2'), code(404));
});

test('student membership cannot use staff repositories to read all classmates or private courses', async () => {
  const collections = data(), ctx = await context(user('s', 'student'), member('s', 'A', 'student'));
  await assert.rejects(requireCourseReference(ctx, collections.courses, 'course-A'), code(403));
  for (const resource of ['courses', 'orders', 'enrollments', 'practiceAttempts', 'assets'])
    await assert.rejects(repo(ctx, collections, resource).find(), code(403));
});

test('foreign updates/deletes and ownership/NoSQL injection fail without mutating records', async () => {
  const collections = data(), r = repo(await context(), collections), before = structuredClone(collections.courses.rows);
  await assert.rejects(r.update({ _id: 'course-B' }, { title: 'Hijack' }), code(404));
  await assert.rejects(r.remove({ _id: 'course-B' }), code(404));
  for (const filter of [{ tenantId: 'B' }, { $or: [{}] }, { _id: { $ne: null } },
    { 'tenantId.x': 'B' }, { status: { $regex: '.*' } }])
    await assert.rejects(r.find({ filter }), code(400));
  for (const patch of [{ tenantId: 'B' }, { _id: 'other' }, { ownerId: 'attacker' },
    { instructorId: 'attacker' }, { $set: { title: 'bad' } }, { 'sections.0.tenantId': 'B' },
    { title: { $ne: 'bad' } }, { description: JSON.parse('{"__proto__":{"polluted":true}}') }])
    await assert.rejects(r.update({ _id: 'course-A' }, patch), code(400));
  await assert.rejects(r.update({ _id: 'course-A' }, { title: 'x' }, { upsert: true }), code(400));
  await assert.rejects(r.update({}, { title: 'all' }), code(400));
  assert.throws(() => r.aggregate([{ $lookup: { from: 'users' } }]), code(400));
  assert.throws(() => r.bulkWrite([]), code(400));
  assert.deepEqual(collections.courses.rows, before);
  assert.equal({}.polluted, undefined);
});

test('legitimate writes bind canonical tenant; lifecycle and child-reference guards are enforced', async () => {
  const collections = data(), ctx = await context(), r = repo(ctx, collections);
  const created = await r.insert({ _id: 'new-A', title: 'New', status: 'draft' });
  assert.equal(created.tenantId, 'A');
  await assert.rejects(r.insert({ _id: 'new-B', tenantId: 'B', title: 'Bad', status: 'draft' }), code(400));
  await assert.rejects(r.insert({ _id: 'published', title: 'Bad', status: 'published' }), code(400));
  assert.equal((await r.update({ _id: 'new-A' }, { title: 'Updated' })).modifiedCount, 1);
  assert.equal((await r.remove({ _id: 'new-A' })).deletedCount, 1);
  assert.equal(await r.findOne({ _id: 'new-A' }), null);
  const assets = repo(ctx, collections, 'assets');
  await assert.rejects(assets.insert({ _id: 'bad', courseId: 'course-B', title: 'Bad' }), code(404));
  await assert.rejects(assets.insert({ _id: 'bad', courseId: 'course-A', lessonId: 'lesson-B', title: 'Bad' }), code(404));
  const valid = await assets.insert({ _id: 'new-asset', courseId: 'course-A', lessonId: 'lesson-A', title: 'Notes' });
  assert.equal(valid.tenantId, 'A');
  await assert.rejects(assets.update({ _id: valid._id, courseId: 'course-A' }, { courseId: 'course-B' }), code(400));
  for (const resource of ['orders', 'enrollments', 'practiceAttempts'])
    await assert.rejects(repo(ctx, collections, resource).update({ _id: resource + '-A', courseId: 'course-A' }, { status: 'active' }), code(403));
});

test('nested course/lesson references and missing tenant records fail closed', async () => {
  const collections = data(), ctx = await context();
  assert.equal((await requireCourseReference(ctx, collections.courses, 'course-A', { lessonId: 'lesson-A' }))._id, 'course-A');
  await assert.rejects(requireCourseReference(ctx, collections.courses, 'course-A', { lessonId: 'lesson-B' }), code(404));
  await assert.rejects(requireCourseReference(ctx, collections.courses, 'course-B'), code(404));
  await assert.rejects(requireCourseReference(ctx, collections.courses, 'legacy'), code(404));
  collections.assets.rows[0].lessonId = 'lesson-B';
  await assert.rejects(repo(ctx, collections, 'assets').findOne({ _id: 'assets-A', courseId: 'course-A' }), code(404));
  collections.courses.findOne = async () => ({ _id: 'course-A', tenantId: 'B' });
  await assert.rejects(repo(ctx, collections).findOne({ _id: 'course-A' }), code(404));
});

test('session propagation, bounded queries and restricted collection allowlist', async () => {
  const collections = data(), ctx = await context(), session = { fixture: 'transaction' };
  const r = repo(ctx, collections, 'assets', session);
  await r.count({ courseId: 'course-A' });
  assert.equal(collections.courses.calls.at(-1)[2].session, session);
  assert.equal(collections.assets.calls.at(-1)[2].session, session);
  assert.deepEqual(collections.assets.calls.at(-1)[1], { $and: [{ tenantId: 'A' }, { courseId: 'course-A' }] });
  for (const page of [0, -1, 1001, 1.5, '1'])
    await assert.rejects(repo(ctx, collections).find({ page }), code(400));
  for (const pageSize of [0, 101, 1.5])
    await assert.rejects(repo(ctx, collections).find({ pageSize }), code(400));
  for (const resource of ['users', 'sessions', 'tutor', 'tutorConversations', 'settings', '__proto__'])
    assert.throws(() => repo(ctx, collections, resource), code(400));
  assert.throws(() => repo({ ...ctx }, collections), code(403));
});

test('authorized payload is snapshotted before awaiting, preventing mutation after validation', async () => {
  const collections = data(), ctx = await context(), patch = { title: 'Safe' };
  const work = repo(ctx, collections).update({ _id: 'course-A' }, patch);
  patch.title = { $where: 'bad' };
  await work;
  assert.equal(collections.courses.rows[0].title, 'Safe');
});

test('schema definitions validate isolated documents without altering global models or connecting', async () => {
  const isolated = new mongoose.Mongoose();
  const Tenant = isolated.model('FoundationTenant', tenantSchema.clone());
  const Membership = isolated.model('FoundationMember', membershipSchema.clone());
  const Grant = isolated.model('FoundationGrant', platformGrantSchema.clone());
  const t = { _id: 'A', name: 'A academy', slug: 'academy-a', ownerUserId: 'a', status: 'pending',
    revision: 0, createdAt: clock(), updatedAt: clock() };
  await new Tenant(t).validate();
  assert.throws(() => new Tenant({ ...t, extra: true }), /not in schema/);
  await assert.rejects(new Tenant({ ...t, slug: 'bad.domain' }).validate());
  await new Membership({ ...member('a', 'A'), createdAt: clock(), updatedAt: clock() }).validate();
  await assert.rejects(new Membership({ ...member('s', 'A', 'student', { permissions: ['sales.read'] }),
    createdAt: clock(), updatedAt: clock() }).validate());
  await new Grant({ ...grant(), createdAt: clock() }).validate();
  await assert.rejects(new Grant({ ...grant({ approvedBy: 'p' }), createdAt: clock() }).validate());
  for (const schema of [tenantSchema, membershipSchema, platformGrantSchema]) {
    assert.equal(schema.options.autoCreate, false);
    assert.equal(schema.options.autoIndex, false);
    assert.equal(schema.options.bufferCommands, false);
  }
  assert.equal(membershipSchema.indexes().some(([keys, options]) => keys.tenantId === 1 && keys.userId === 1 && options.unique), true);
  assert.equal(isolated.connection.readyState, 0);
});

test('fresh-process import has no connection, collection/index or global model side effects', () => {
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import mongoose from 'mongoose';
    const blocked = () => { throw new Error('Unexpected database/model side effect'); };
    mongoose.connect = blocked;
    mongoose.Connection.prototype.openUri = blocked;
    mongoose.model = blocked;
    mongoose.Collection.prototype.createIndex = blocked;
    mongoose.Collection.prototype.createCollection = blocked;
    await import('./server/tenancy/models.js');
    await import('./server/tenancy/repository.js');
    if (mongoose.connection.readyState !== 0 || Object.keys(mongoose.models).length) process.exit(1);
    console.log('disconnected-no-models');
  `], { cwd: process.cwd(), encoding: 'utf8', timeout: 10000 });
  assert.equal(output.trim(), 'disconnected-no-models');
});

test('HTTP fixture: two academies, staff/student/admin denial and explicit platform access', async () => {
  // Synthetic server only; never import app.js, db.js, seed.js or real session data.
  const collections = data(), app = express();
  const users = { a: user('a'), b: user('b'), s: user('s', 'student'), legacyAdmin: user('legacyAdmin', 'admin'), p: user('p') };
  const memberships = [member('a', 'A'), member('b', 'B'), member('s', 'A', 'student')];
  app.use(express.json());
  app.use((req, res, next) => { req.user = users[req.headers['x-fixture-user']]; next(); });
  app.get('/academy/:tenantId/:resource', async (req, res) => {
    const ctx = await resolveTenantContext({ user: req.user, tenantId: req.params.tenantId,
      loadTenant: async id => ['A', 'B'].includes(id) ? { _id: id, ownerUserId: id === 'A' ? 'a' : 'b', status: 'active' } : null,
      loadMembership: async ({ tenantId, userId }) => memberships.find(m => m.tenantId === tenantId && m.userId === userId), clock });
    const filter = { ...(req.query.id ? { _id: req.query.id } : {}), ...(req.query.courseId ? { courseId: req.query.courseId } : {}) };
    res.json(await repo(ctx, collections, req.params.resource).find({ filter }));
  });
  app.patch('/academy/:tenantId/courses/:id', async (req, res) => {
    const ctx = await resolveTenantContext({ user: req.user, tenantId: req.params.tenantId,
      loadTenant: async id => ({ _id: id, ownerUserId: id === 'A' ? 'a' : 'b', status: 'active' }),
      loadMembership: async ({ tenantId, userId }) => memberships.find(m => m.tenantId === tenantId && m.userId === userId), clock });
    res.json(await repo(ctx, collections).update({ _id: req.params.id }, req.body));
  });
  app.get('/platform', async (req, res) => {
    const ctx = await resolvePlatformContext({ user: req.user, grantId: 'grant-P',
      loadGrant: async ({ userId }) => userId === 'p' ? grant() : null, clock });
    requirePlatformPermission(ctx, 'platform.overview.read');
    res.json({ allowed: true });
  });
  app.use((error, req, res, next) => res.status(error.status || 500).json({ error: 'Denied' }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (path, who, options = {}) => fetch(base + path, {
    ...options, headers: { ...(who ? { 'x-fixture-user': who } : {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  try {
    assert.equal((await request('/academy/A/courses')).status, 401);
    assert.equal((await request('/academy/B/courses', 'a')).status, 403);
    assert.equal((await request('/academy/A/courses', 'b')).status, 403);
    assert.equal((await request('/academy/A/courses', 's')).status, 403);
    assert.equal((await request('/academy/A/courses', 'legacyAdmin')).status, 403);
    const own = await request('/academy/A/courses', 'a');
    assert.equal(own.status, 200);
    assert.equal((await own.json()).length, 2);
    const foreignId = await request('/academy/A/courses?id=course-B', 'a');
    assert.deepEqual(await foreignId.json(), []);
    for (const resource of ['orders', 'assets', 'enrollments', 'practiceAttempts'])
      assert.equal((await request('/academy/A/' + resource + '?courseId=course-B', 'a')).status, 404);
    assert.equal((await request('/academy/A/courses/course-B', 'a', { method: 'PATCH', body: JSON.stringify({ title: 'Hijack' }) })).status, 404);
    assert.equal((await request('/academy/A/courses/course-A', 'a', { method: 'PATCH', body: JSON.stringify({ tenantId: 'B' }) })).status, 400);
    assert.equal((await request('/platform', 'legacyAdmin')).status, 403);
    assert.equal((await request('/platform', 'a')).status, 403);
    assert.equal((await request('/platform', 's')).status, 403);
    assert.equal((await request('/platform', 'p')).status, 200);
    assert.equal(collections.courses.rows.find(row => row._id === 'course-B').title, 'Private B course');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(e => e ? reject(e) : resolve()));
  }
});
