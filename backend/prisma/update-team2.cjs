const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  await db.teamMember.deleteMany({});
  console.log('Removed all existing team members');

  const team = [
    { name: 'Sahan Chamod', role: 'Co-Founder', sortOrder: 1 },
    { name: 'Enosh Rodrigo', role: 'Co-Founder', sortOrder: 2 },
    { name: 'Nisal Perera', role: 'Co-Founder', sortOrder: 3 },
    { name: 'Rohit Mathavan', role: 'Co-Founder', sortOrder: 4 },
  ];

  for (const t of team) {
    await db.teamMember.create({ data: { ...t, image: '', visible: true } });
  }
  console.log(`Added ${team.length} co-founders`);
}

main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
