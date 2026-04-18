import { PrismaClient } from "@prisma/client";

export async function seedPermissions(prisma: PrismaClient) {
    const permissions = [
        { name: "Create User", action: "USER:CREATE" },
        { name: "Read User", action: "USER:READ" },
        { name: 'Update user', action: "USER:UPDATE" },
        { name: "Assign User", action: "USER:ASSIGN" },
        { name: "Delete user", action: "USER:DELETE" },
        { name: "Create Role", action: "ROLE:CREATE" },
        { name: "Read Role", action: "ROLE:READ" },
        { name: "Update Role", action: "ROLE:UPDATE" },
        { name: "Assign Role", action: "ROLE:ASSIGN" },
        { name: "Delete Role", action: "ROLE:DELETE" },
        { name: "Create Permission", action: "PERMISSION:CREATE" },
        { name: "Read Permission", action: "PERMISSION:READ" },
        { name: "Update Permission", action: "PERMISSION:UPDATE" },
        { name: "Assign Permission", action: "PERMISSION:ASSIGN" },
        { name: "Delete Permission", action: "PERMISSION:DELETE" },
    ];

    for (const permission of permissions) {
        await prisma.permission.upsert({
            where: { action: permission.action },
            update: {},
            create: permission,
        });
    }

    console.log('Seeding Sample Permission');
}

const prisma = new PrismaClient();

if (require.main === module) {
    seedPermissions(prisma)
        .catch(console.error)
        .finally(() => prisma.$disconnect());
}