// Run from the project root. Existing content and service records are preserved.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });
const { PrismaClient } = require('@prisma/client');
const { upgradeContent } = require('./site-defaults.cjs');
const fs = require('node:fs'), os = require('node:os');
const db = new PrismaClient();
async function main() {
  const page = await db.page.findUnique({ where: { slug: 'home' } });
  if (!page?.seo) throw new Error('Initialize website content before migrating.');
  if ((page.seo.contentVersion || 0) >= 2) { console.log('Website content is already migrated.'); return; }
  const services = await db.service.findMany();
  const backup = fs.mkdtempSync(path.join(os.tmpdir(), 's3olabs-content-migration-'));
  fs.writeFileSync(path.join(backup, 'before.json'), JSON.stringify({ page, services }, null, 2));
  const legacy = page.seo.sections.find(section => section.module === 'services' || section.id === 'services');
  const images = ['/images/service-custom.jpg', '/images/service-web.jpg', '/images/service-mobile.jpg', '/images/service-cloud.jpg'];
  await db.$transaction(async tx => {
    for (const [index, card] of (legacy?.cards || []).entries()) {
      const slug = card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'service-' + index;
      const existing = await tx.service.findFirst({ where: { OR: [{ slug }, { title: card.title }] } });
      if (!existing) await tx.service.create({ data: { slug, title: card.title, shortDescription: card.description, fullDescription: card.description, image: card.image || images[index % images.length], status: 'PUBLISHED' } });
    }
    const updated = await tx.page.updateMany({ where: { id: page.id, updatedAt: page.updatedAt }, data: { seo: upgradeContent(page.seo) } });
    if (updated.count !== 1) throw new Error('Content changed during migration; rerun to preserve the latest edits.');
    await tx.activityLog.create({ data: { action: 'CONTENT_MIGRATED', resource: page.id, result: 'SUCCESS' } });
  });
  console.log('Website defaults migrated to editable database content. Backup: ' + backup);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
