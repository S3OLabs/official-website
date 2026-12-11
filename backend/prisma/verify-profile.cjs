// Run against the local apps. Uses disposable accounts; never changes the real admin.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');
const db = new PrismaClient();
const base = 'http://localhost:3000/api/v1';
const digest = value => createHash('sha256').update(value).digest('hex');
const prefix = 'profile-qa-' + randomUUID();
const emails = [prefix + '@example.test', prefix + '-updated@example.test', prefix + '-member@example.test'];
const password = randomBytes(24).toString('base64url');
const newPassword = randomBytes(24).toString('base64url');
const ids = [];
const identifiers = emails.map(digest);

async function login(email, secret = password) {
  return fetch(base + '/auth/login', {
    method: 'POST', headers: { Origin: 'http://localhost:3000', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: secret }),
  });
}
async function session(email, secret = password) {
  const response = await login(email, secret);
  assert.equal(response.status, 201, 'Fixture sign-in');
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const me = await (await fetch(base + '/auth/me', { headers: { cookie } })).json();
  return { cookie, headers: { cookie, Origin: 'http://localhost:3000', 'Content-Type': 'application/json', 'x-csrf-token': me.csrfToken } };
}
const put = (path, data, headers) => fetch(base + path, { method: 'PUT', headers, body: JSON.stringify(data) });

async function main() {
  const baseline = await db.user.count();
  try {
    const role = await db.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
    const admin = await db.user.create({ data: { email: emails[0], passwordHash: await argon2.hash(password), accountStatus: 'ACTIVE', roles: { create: { roleId: role.id } } } });
    ids.push(admin.id); identifiers.push(digest('profile:' + admin.id));
    const member = await db.user.create({ data: { email: emails[2], passwordHash: await argon2.hash(password), accountStatus: 'ACTIVE' } });
    ids.push(member.id);
    assert.equal((await fetch('http://localhost:3000/register')).status, 404, 'Removed registration page');
    assert.equal((await fetch(base + '/auth/register', { method: 'POST', headers: { Origin: 'http://localhost:3000', 'Content-Type': 'application/json' }, body: JSON.stringify({ email: emails[2], password }) })).status, 404, 'Removed registration API');
    assert.equal((await login(emails[2])).status, 401, 'Non-admin sign-in denied');
    assert.equal((await fetch(base + '/admin/profile')).status, 401, 'Profile requires sign-in');
    const raw = randomBytes(32).toString('hex');
    await db.session.create({ data: { userId: member.id, familyId: digest(raw), idleExpiresAt: new Date(Date.now() + 900000), absoluteExpiresAt: new Date(Date.now() + 3600000) } });
    assert.equal((await fetch(base + '/admin/profile', { headers: { cookie: 's3olabs_session=' + raw } })).status, 403, 'Profile requires Super Admin role');

    const first = await session(emails[0]);
    const second = await session(emails[0]);
    const profile = await (await fetch(base + '/admin/profile', { headers: first.headers })).json();
    assert.deepEqual(Object.keys(profile).sort(), ['createdAt', 'email', 'updatedAt']);
    assert.equal((await fetch(base + '/admin/users', { headers: first.headers })).status, 404, 'Removed users API');
    assert.equal((await fetch('http://localhost:3000/admin/users', { headers: { cookie: first.cookie } })).status, 404, 'Removed users page');
    const noCsrf = { ...first.headers }; delete noCsrf['x-csrf-token'];
    const emailChange = { email: emails[1], currentPassword: password };
    assert.equal((await put('/admin/profile/email', emailChange, noCsrf)).status, 403, 'Email requires CSRF');
    assert.equal((await put('/admin/profile/password', { currentPassword: password, newPassword }, noCsrf)).status, 403, 'Password requires CSRF');
    assert.equal((await put('/admin/profile/email', emailChange, { ...first.headers, Origin: 'https://invalid.example' })).status, 403, 'Origin validation');
    assert.equal((await put('/admin/profile/email', { ...emailChange, currentPassword: 'incorrect-password' }, first.headers)).status, 400, 'Current password required');
    assert.equal((await put('/admin/profile/email', { email: 'invalid', currentPassword: password }, first.headers)).status, 400, 'Email validation');
    assert.equal((await put('/admin/profile/email', { email: emails[2], currentPassword: password }, first.headers)).status, 409, 'Duplicate email');
    assert.equal((await put('/admin/profile/password', { currentPassword: password, newPassword: 'short' }, first.headers)).status, 400, 'Password length');
    assert.equal((await put('/admin/profile/password', { currentPassword: password, newPassword: password }, first.headers)).status, 400, 'Different password required');

    const resetToken = randomBytes(32).toString('hex');
    const reset = await db.passwordResetToken.create({ data: { userId: admin.id, tokenHash: digest(resetToken), expiresAt: new Date(Date.now() + 3600000) } });
    const emailResult = await put('/admin/profile/email', emailChange, first.headers);
    assert.equal(emailResult.status, 200, 'Email change'); assert.equal((await emailResult.json()).email, emails[1]);
    assert.equal((await fetch(base + '/auth/me', { headers: { cookie: second.cookie } })).status, 401, 'Other sessions revoked after email change');
    assert.equal((await (await fetch(base + '/auth/me', { headers: first.headers })).json()).email, emails[1], 'Current session preserved');
    assert.ok((await db.passwordResetToken.findUniqueOrThrow({ where: { id: reset.id } })).usedAt, 'Old recovery tokens invalidated');
    assert.equal((await login(emails[0])).status, 401, 'Old email no longer signs in');
    const third = await session(emails[1]);
    const passwordResult = await put('/admin/profile/password', { currentPassword: password, newPassword }, first.headers);
    assert.equal(passwordResult.status, 200, 'Password change');
    assert.match(passwordResult.headers.get('set-cookie'), /s3olabs_session=;/, 'Session cookie cleared');
    for (const cookie of [first.cookie, third.cookie]) assert.equal((await fetch(base + '/auth/me', { headers: { cookie } })).status, 401, 'All old sessions revoked');
    assert.equal((await login(emails[1])).status, 401, 'Old password denied');
    const final = await session(emails[1], newPassword);
    for (let attempt = 0; attempt < 4; attempt++) assert.equal((await put('/admin/profile/email', { email: emails[0], currentPassword: 'incorrect-password' }, final.headers)).status, 400);
    assert.equal((await put('/admin/profile/email', { email: emails[0], currentPassword: newPassword }, final.headers)).status, 429, 'Profile password attempts are rate limited');
    assert.equal((await fetch(base + '/auth/logout', { method: 'POST', headers: final.headers })).status, 201);
    console.log('PASS: no registration/users routes, superadmin-only sign-in, protected profile, email validation, current-password checks, CSRF/origin, credential changes, recovery invalidation, session revocation and rate limiting.');
  } finally {
    await db.$transaction(async tx => {
      await tx.activityLog.deleteMany({ where: { actorId: { in: ids } } });
      await tx.user.deleteMany({ where: { id: { in: ids } } });
      await tx.loginAttempt.deleteMany({ where: { emailIdentifierHash: { in: identifiers } } });
    });
    assert.equal(await db.user.count(), baseline, 'Original accounts preserved');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
