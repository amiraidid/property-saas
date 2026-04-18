import { PrismaClient } from "@prisma/client";

export async function seedAssignPermissionsToAdminRoles(prisma: PrismaClient) {
    const adminRoles = await prisma.role.findUnique({ where: {name: "ADMIN" }});
    if (!adminRoles) {
        throw new Error('ADMIN role not found');
    }
    const permissions = await prisma.permission.findMany({});

    for(const permission of permissions) {
        await prisma.rolePermission.upsert({
            where: { roleId_permissionId: { roleId: adminRoles.id, permissionId: permission.id } },
            update: {},
            create: {
                permissionId: permission.id,
                roleId: adminRoles.id
            }
        });
    }

    console.log("Assigned Admin Roles to All Permissions");
}

const prisma = new PrismaClient();

if (require.main === module) {
  seedAssignPermissionsToAdminRoles(prisma)
    .catch(console.error)
    .finally(() => prisma.$disconnect());
}