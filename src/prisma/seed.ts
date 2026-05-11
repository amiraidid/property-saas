import { PrismaClient } from '@prisma/client';
import { seedPermissions } from './seeding/permission.seed';
import { seedRoles } from './seeding/roles.seed';
import { seedUser } from './seeding/user.seed';
import { seedAssignPermissionsToAdminRoles } from './seeding/assign-permissions-to-admin-roles';
import { seedAccounts } from './seeding/accounts.seed';

const prisma = new PrismaClient();

async function main() {
  await seedRoles(prisma);
  await seedPermissions(prisma);
  await seedUser(prisma);
  await seedAssignPermissionsToAdminRoles(prisma);
  await seedAccounts(prisma)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());