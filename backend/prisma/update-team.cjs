const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  // Delete all existing team members
  await db.teamMember.deleteMany({});
  console.log('Removed all existing team members');

  // Add new team members
  const team = [
    { name: 'Sahan Chamod', role: 'Founder & CEO', sortOrder: 1 },
    { name: 'Enosh Rodrigo', role: 'CTO & Lead Architect', sortOrder: 2 },
    { name: 'Nisal Perera', role: 'Head of Engineering', sortOrder: 3 },
    { name: 'Rohit Mathavan', role: 'Senior Full-Stack Engineer', sortOrder: 4 },
  ];

  for (const t of team) {
    await db.teamMember.create({ data: { ...t, image: '', visible: true } });
  }
  console.log(`Added ${team.length} new team members`);
}

main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
