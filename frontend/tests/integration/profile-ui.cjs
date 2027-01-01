// Local browser check using disposable accounts; never changes the real admin.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'));
const db = new PrismaClient();
const digest = value => createHash('sha256').update(value).digest('hex');
const prefix = 'profile-ui-' + randomUUID();
const email = prefix + '@example.test';
const newEmail = prefix + '-new@example.test';
const password = randomBytes(24).toString('base64url');
const newPassword = randomBytes(24).toString('base64url');
const output = path.join(os.tmpdir(), 's3olabs-profile-qa');
let id, browser;

async function signIn(page, address, secret) {
  await page.getByLabel(/^Email/).fill(address);
  await page.getByLabel(/^Password/).fill(secret);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/admin');
  await page.getByRole('heading', { name: 'Your website, at a glance', exact: true }).waitFor();
}

async function main() {
  const baseline = await db.user.count();
  try {
    const role = await db.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
    const account = await db.user.create({ data: { email, passwordHash: await argon2.hash(password), accountStatus: 'ACTIVE', roles: { create: { roleId: role.id } } } });
    id = account.id;
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage(); const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    fs.mkdirSync(output, { recursive: true });
    await page.goto('http://localhost:4001/', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('footer a[href="/login"]').count(), 0, 'No footer sign-in link');
    assert.equal(await page.locator('a[href="/register"]').count(), 0, 'No registration links');
    await page.goto('http://localhost:4001/login');
    assert.equal(await page.locator('a[href="/register"]').count(), 0);
    await signIn(page, email, password);
    assert.equal(await page.getByRole('link', { name: 'Users', exact: true }).count(), 0, 'Users replaced');
    await page.getByRole('button', { name: 'Open profile', exact: true }).click();
    await page.waitForURL('**/admin/profile');
    const emailForm = page.getByRole('form', { name: 'Email address', exact: true });
    const passwordForm = page.getByRole('form', { name: 'Change password', exact: true });
    await emailForm.getByLabel(/^Email address/).waitFor();
    assert.equal(await emailForm.getByLabel(/^Email address/).inputValue(), email);
    await page.screenshot({ path: path.join(output, 'profile-desktop.png'), fullPage: true });
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Profile overflow at ' + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(output, 'profile-mobile.png'), fullPage: true });
    await emailForm.getByLabel(/^Email address/).fill(newEmail);
    await emailForm.getByRole('button', { name: 'Update email', exact: true }).click();
    await emailForm.getByRole('alert').filter({ hasText: 'Enter your current password' }).waitFor();
    await emailForm.getByLabel(/^Current password/).fill(password);
    await emailForm.getByRole('button', { name: 'Update email', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Email updated.' }).waitFor();
    assert.equal(await page.locator('.cms-profile-link strong').innerText(), newEmail.split('@')[0], 'Header updates to new email');
    await page.reload(); await emailForm.getByLabel(/^Email address/).waitFor();
    assert.equal(await emailForm.getByLabel(/^Email address/).inputValue(), newEmail, 'Email persists');
    await passwordForm.getByLabel(/^Current password/).fill(password);
    await passwordForm.getByLabel(/^New password/).fill(newPassword);
    await passwordForm.getByLabel(/^Confirm new password/).fill(newPassword + 'x');
    await passwordForm.getByRole('button', { name: 'Update password', exact: true }).click();
    await passwordForm.getByRole('alert').filter({ hasText: 'do not match' }).waitFor();
    await passwordForm.getByLabel(/^Confirm new password/).fill(newPassword);
    await passwordForm.getByRole('button', { name: 'Update password', exact: true }).click();
    await page.waitForURL('**/login');
    await signIn(page, newEmail, newPassword);
    assert.deepEqual(errors, [], 'Browser runtime errors');
    console.log('PASS: removed public account links, Profile replaces Users, account shortcut, mobile layout, current-password validation, email persistence, password confirmation, sign-out and sign-in with updated credentials.');
    console.log('Screenshots: ' + output);
  } finally {
    if (browser) await browser.close();
    if (id) {
      await db.$transaction(async tx => {
        await tx.activityLog.deleteMany({ where: { actorId: id } });
        await tx.user.deleteMany({ where: { id } });
        await tx.loginAttempt.deleteMany({ where: { emailIdentifierHash: { in: [digest(email), digest(newEmail), digest('profile:' + id)] } } });
      });
    }
    assert.equal(await db.user.count(), baseline, 'Original accounts preserved');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
