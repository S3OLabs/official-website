// Local integration check: lists, reorders, adds and removes the audiences of the Hero heading in the
// admin, publishes them, reads the website, then restores the saved content.
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'));
const base = process.env.ADMIN_TEST_URL || 'http://localhost:4001';
const tag = 'aud-' + Date.now();
const credentialFile = path.resolve(__dirname, '../../../admin-credentials.local.txt');
const credentials = fs.existsSync(credentialFile) ? fs.readFileSync(credentialFile, 'utf8') : '';
let browser, context, original, currentVersion, csrf;
async function api(route, options = {}) {
  const response = await context.request.fetch(base + '/api/v1/' + route, { ...options, headers: { Origin: base, 'x-csrf-token': csrf || '', ...options.headers } });
  assert.ok(response.ok(), route + ': ' + response.status() + ' ' + (response.ok() ? '' : await response.text()));
  return response.json();
}
async function publish(content) {
  const saved = await api('admin/content', { method: 'PUT', data: content });
  currentVersion = saved.updatedAt;
  return saved.seo;
}
const area = (site, id) => site.sections.find(section => (section.module || section.id) === id);
const lower = names => names.map(name => name.trim().toLowerCase());
(async () => {
  try {
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const deadline = Date.now() + 30000;
    while (true) {
      try { if ((await context.request.get(base + '/api/v1/health')).ok()) break; } catch {}
      assert.ok(Date.now() < deadline, 'API startup timed out');
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    const email = process.env.ADMIN_TEST_EMAIL || credentials.match(/^Email:\s*(.+)$/im)?.[1].trim();
    const password = process.env.ADMIN_TEST_PASSWORD || credentials.match(/^Password:\s*(.+)$/im)?.[1].trim();
    assert.ok(email && password, 'Provide local admin credentials or ADMIN_TEST_EMAIL/ADMIN_TEST_PASSWORD');
    await api('auth/login', { method: 'POST', data: { email, password } });
    csrf = (await api('auth/me')).csrfToken;
    const baseline = await api('admin/content'); original = baseline.seo;
    const backup = fs.mkdtempSync(path.join(os.tmpdir(), 's3olabs-audience-check-'));
    fs.writeFileSync(path.join(backup, 'content-before.json'), JSON.stringify(baseline, null, 2));

    // A known heading with three audiences to start from.
    const candidate = structuredClone(original);
    area(candidate, 'hero').visible = true;
    area(candidate, 'hero').title = tag + ' built for [first group | second group | third group].';
    await publish(candidate);

    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const heading = page.getByRole('textbox', { name: 'Heading', exact: true }).first();
    const rows = page.getByRole('textbox', { name: /^Audience \d+$/ });
    const row = number => page.getByRole('textbox', { name: 'Audience ' + number, exact: true });
    const button = name => page.getByRole('button', { name, exact: true });
    const listed = () => rows.evaluateAll(inputs => inputs.map(input => input.value));
    const openEditor = async () => { await page.goto(base + '/admin/hero', { waitUntil: 'networkidle' }); await heading.waitFor(); };
    const publishFromPage = async () => {
      const saved = page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith('/api/v1/admin/content'));
      await page.locator('.cms-page-heading').getByRole('button', { name: 'Publish changes', exact: true }).click();
      const response = await saved;
      assert.ok(response.ok(), 'Publishing is accepted');
      currentVersion = (await response.json()).updatedAt;
    };
    // What a visitor gets: the audiences under the heading, the heading itself and the page title.
    const website = async () => {
      const site = await context.newPage();
      await site.goto(base + '/', { waitUntil: 'domcontentloaded' });
      const title = site.getByRole('heading', { level: 1 }).first();
      const result = {
        audiences: lower(await site.getByRole('group', { name: 'Who we work with' }).getByRole('button').allInnerTexts()),
        spoken: await title.getAttribute('aria-label'),
        heading: (await title.innerText()).replace(/\s+/g, ' ').trim(),
        pageTitle: await site.title(),
      };
      await site.close();
      return result;
    };

    await openEditor();
    assert.equal(await heading.inputValue(), tag + ' built for [first group | second group | third group].');
    assert.deepEqual(await listed(), ['first group', 'second group', 'third group'], 'The admin lists the audiences in the saved order');

    // Reorder.
    assert.ok(await button('Move audience 1 up').isDisabled() && await button('Move audience 3 down').isDisabled(), 'The ends of the list cannot move further');
    await button('Move audience 3 up').click();
    await button('Move audience 1 down').click();
    assert.deepEqual(await listed(), ['third group', 'first group', 'second group']);
    assert.equal(await heading.inputValue(), tag + ' built for [third group | first group | second group].', 'Reordering rewrites the heading');

    // Add. The characters that mark the list cannot be typed into a row.
    await button('Add audience').click();
    assert.deepEqual(await listed(), ['third group', 'first group', 'second group', '']);
    await row(4).fill('fourth [group] |');
    assert.ok(!/[[\]|]/.test(await row(4).inputValue()), 'Brackets and bars are dropped from a row');
    await row(4).fill('fourth group');
    assert.equal(await heading.inputValue(), tag + ' built for [third group | first group | second group | fourth group].');
    await publishFromPage();
    let site = await website();
    assert.deepEqual(site.audiences, ['third group', 'first group', 'second group', 'fourth group'], 'The website shows the audiences in the new order');
    assert.equal(site.spoken, tag + ' built for third group, first group, second group and fourth group.');
    assert.ok(site.pageTitle.includes(tag + ' built for fourth group'), 'The page title uses the last audience: ' + site.pageTitle);
    await openEditor();
    assert.deepEqual(await listed(), ['third group', 'first group', 'second group', 'fourth group'], 'The order is kept after reloading the admin');
    console.log('PASS the admin lists the audiences, reorders them and adds one; the website follows after publishing.');

    // Remove, down to one audience: the heading becomes an ordinary sentence.
    await button('Remove audience 1').click();
    await button('Remove audience 1').click();
    await button('Remove audience 2').click();
    assert.deepEqual(await listed(), ['second group']);
    assert.equal(await heading.inputValue(), tag + ' built for [second group].');
    await publishFromPage();
    site = await website();
    assert.deepEqual(site.audiences, [], 'One audience is not shown as a list');
    assert.equal(site.heading, tag + ' built for second group.', 'One audience reads as a sentence, without brackets');
    assert.ok(site.pageTitle.includes(tag + ' built for second group'), 'Page title with one audience: ' + site.pageTitle);
    await openEditor();
    assert.deepEqual(await listed(), ['second group']);

    // Remove the last one, then add audiences to a heading that has none.
    await button('Remove audience 1').click();
    assert.equal(await rows.count(), 0);
    assert.equal(await heading.inputValue(), tag + ' built for.', 'Removing the last audience takes the brackets away');
    await button('Add audience').click();
    await row(1).fill('everyone');
    await button('Add audience').click();
    await row(2).fill('someone');
    assert.equal(await heading.inputValue(), tag + ' built for [everyone | someone].', 'Audiences are added at the end of the heading');
    await publishFromPage();
    site = await website();
    assert.deepEqual(site.audiences, ['everyone', 'someone'], 'Audiences added to a plain heading reach the website');
    assert.equal(site.spoken, tag + ' built for everyone and someone.');
    console.log('PASS audiences can be removed down to none and added again; one audience reads as a plain sentence.');

    // Limits, and a list typed into the heading by hand.
    await openEditor();
    while (await rows.count() < 6) await button('Add audience').click();
    assert.ok(await button('Add audience').isDisabled(), 'Six audiences at most');
    await heading.fill(tag + ' for [one | two');
    assert.equal(await rows.count(), 0, 'An unfinished list is not shown as rows');
    assert.equal(await button('Add audience').count(), 0, 'An unfinished list cannot be added to');
    await heading.fill(tag + ' for [one | two]!');
    assert.deepEqual(await listed(), ['one', 'two'], 'A list typed into the heading appears as rows');
    assert.deepEqual(errors, [], 'No browser errors');
    console.log('PASS the six-audience limit, unfinished lists and lists typed by hand.');
  } finally {
    if (context && csrf) {
      try {
        if (original && currentVersion) {
          const latest = await api('admin/content');
          assert.equal(latest.updatedAt, currentVersion, 'Content changed concurrently; do not overwrite another edit');
          await publish(original);
          assert.deepEqual((await api('admin/content')).seo, original, 'Original content restored');
          console.log('PASS original content restored.');
        }
      } finally { await api('auth/logout', { method: 'POST' }).catch(() => {}); }
    }
    if (browser) await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
