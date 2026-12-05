const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  const user = await db.user.update({
    where: { email: 'admin@s3olabs.studio' },
    data: { accountStatus: 'ACTIVE' },
  });
  console.log('User activated:', user.id, user.email);

  let role = await db.role.findFirst({ where: { name: 'SUPER_ADMIN' } });
  if (!role) {
    role = await db.role.create({ data: { name: 'SUPER_ADMIN' } });
    console.log('Created SUPER_ADMIN role:', role.id);
  }

  const existing = await db.userRole.findFirst({
    where: { userId: user.id, roleId: role.id },
  });
  if (!existing) {
    await db.userRole.create({ data: { userId: user.id, roleId: role.id } });
    console.log('Assigned SUPER_ADMIN to user');
  } else {
    console.log('User already has SUPER_ADMIN role');
  }
}
main().catch(console.error).finally(() => db.$disconnect());
