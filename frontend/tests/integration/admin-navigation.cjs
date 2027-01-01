// Read-only browser regression check. Draft edits are discarded without publishing.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'),
);
const base = process.env.ADMIN_TEST_URL || 'http://localhost:4001';
const selectors = ['.cms-shell', '.cms-sidebar', '.cms-nav', '.cms-brand', '.cms-topbar', '.cms-footer'];
const modules = ['hero', 'about', 'services', 'projects', 'blog', 'tech-stack', 'testimonials', 'faq', 'team', 'contact', 'content', 'media', 'profile', 'analytics', 'contacts', 'settings', 'activity', ''];
const url = module => base + '/admin' + (module ? '/' + module : '');
let browser, context, page;

async function loaded() {
  await page.locator('.cms-main .cms-panel').first().waitFor();
  await page.waitForFunction(() => !document.querySelector('.cms-main .cms-loading'));
}

async function rememberLayout() {
  await page.evaluate(selectors => {
    window.__adminLayoutNodes = selectors.map(selector => document.querySelector(selector));
  }, selectors);
}

async function sidebarState() {
  return page.locator('.cms-nav').evaluate(node => node.scrollTop);
}

async function assertLayout(scrollTop) {
  assert.ok(await page.evaluate(selectors => selectors.every((selector, index) => document.querySelector(selector) === window.__adminLayoutNodes[index] && window.__adminLayoutNodes[index].isConnected), selectors), 'Sidebar, brand, header and footer keep the same DOM nodes');
  assert.ok(Math.abs(await sidebarState() - scrollTop) < 1, 'Sidebar scroll position preserved');
  assert.equal(await page.locator('.cms-nav [aria-current="page"]').count(), 1, 'One active navigation item');
  assert.equal(await page.locator('.cms-main').evaluate(node => node.scrollTop), 0, 'New main view starts at the top');
}

async function navigate(module, mobile = false) {
  if (mobile) await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  const link = page.locator('.cms-nav a[href="' + new URL(url(module)).pathname + '"]');
  await link.scrollIntoViewIfNeeded();
  const position = await sidebarState();
  await page.locator('.cms-main').evaluate(node => { node.style.scrollBehavior = 'auto'; node.scrollTop = 300; window.__previousAdminMain = node; });
  await link.click();
  await page.waitForURL(url(module));
  await loaded();
  await assertLayout(position);
  assert.ok(await page.evaluate(() => window.__previousAdminMain !== document.querySelector('.cms-main')), 'Only main view remounts');
  assert.equal(await page.locator('.cms-nav a[aria-current="page"]').getAttribute('href'), new URL(url(module)).pathname);
  if (mobile) assert.equal(await page.locator('.cms-sidebar').evaluate(node => getComputedStyle(node).visibility), 'hidden', 'Mobile navigation closes');
}

async function savedContent() {
  const response = await context.request.get(base + '/api/v1/admin/content');
  assert.ok(response.ok());
  return response.json();
}

(async () => {
  const credentialsFile = path.resolve(__dirname, '../../../admin-credentials.local.txt');
  const local = fs.existsSync(credentialsFile) ? fs.readFileSync(credentialsFile, 'utf8') : '';
  const email = process.env.ADMIN_TEST_EMAIL || local.match(/^Email:\s*(.+)$/im)?.[1].trim();
  const password = process.env.ADMIN_TEST_PASSWORD || local.match(/^Password:\s*(.+)$/im)?.[1].trim();
  assert.ok(email && password, 'Provide local admin credentials or ADMIN_TEST_EMAIL/ADMIN_TEST_PASSWORD');
  try {
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
    context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/login', { waitUntil: 'networkidle' });
    await page.getByLabel(/^Email/).fill(email);
    await page.getByLabel(/^Password/).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(url(''));
    await loaded();
    const content = await savedContent();
    await rememberLayout();
    let documents = 0;
    page.on('request', request => { if (request.isNavigationRequest() && request.resourceType() === 'document') documents++; });
    for (const module of modules) await navigate(module);
    assert.equal(documents, 0, 'All admin links use client navigation');
    console.log('PASS all configured views: persistent sidebar/header/footer, stable sidebar scroll and fresh main content.');

    let position = await sidebarState();
    await page.goBack(); await page.waitForURL(url('activity')); await loaded(); await assertLayout(position);
    await page.goForward(); await page.waitForURL(url('')); await loaded(); await assertLayout(position);

    await navigate('hero');
    const heading = page.getByRole('textbox', { name: 'Heading', exact: true }).first();
    const original = await heading.inputValue();
    const draft = original + ' (navigation check)';
    await heading.fill(draft);
    const projects = page.locator('.cms-nav a[href="/admin/projects"]');
    await projects.scrollIntoViewIfNeeded(); position = await sidebarState();
    await projects.click();
    const dialog = page.getByRole('dialog', { name: 'Unsaved changes', exact: true });
    await dialog.waitFor();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal(page.url(), url('hero'));
    assert.equal(await heading.inputValue(), draft, 'Cancel keeps the draft');
    assert.equal(await sidebarState(), position);
    await projects.click();
    await dialog.getByRole('button', { name: 'Discard', exact: true }).click();
    await page.waitForURL(url('projects')); await loaded(); await assertLayout(position);
    await navigate('hero');
    assert.equal(await page.getByRole('textbox', { name: 'Heading', exact: true }).first().inputValue(), original, 'Discard restores saved content');
    console.log('PASS browser Back/Forward and unsaved-change Cancel/Discard behavior.');

    await page.setViewportSize({ width: 390, height: 844 });
    await navigate('profile', true);
    await navigate('team', true);
    await navigate('hero', true);
    assert.equal(documents, 0, 'Mobile admin links also use client navigation');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Mobile view has no horizontal overflow');
    assert.deepEqual(await savedContent(), content, 'No content was changed or published');

    await page.goto(url('profile'), { waitUntil: 'networkidle' }); await loaded();
    assert.equal(await page.locator('.cms-topbar strong').first().innerText(), 'Profile', 'Direct deep link selects its view');
    const invalid = await page.goto(url('users'), { waitUntil: 'networkidle' });
    assert.equal(invalid.status(), 404, 'Removed/invalid modules still return 404');
    const anonymous = await browser.newContext();
    const anonymousPage = await anonymous.newPage();
    await anonymousPage.goto(url('profile'), { waitUntil: 'networkidle' });
    assert.equal(new URL(anonymousPage.url()).pathname, '/login', 'Unauthenticated admin deep link requires login');
    await anonymous.close();
    assert.deepEqual(errors, [], 'No browser errors');
    console.log('PASS mobile navigation, direct links, 404s, authentication and saved-content preservation.');
  } finally {
    if (context) {
      try {
        const response = await context.request.get(base + '/api/v1/auth/me');
        if (response.ok()) { const me = await response.json(); await context.request.post(base + '/api/v1/auth/logout', { headers: { Origin: base, 'x-csrf-token': me.csrfToken } }); }
      } catch {}
    }
    if (browser) await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
