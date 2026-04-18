import { BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

export async function seedUser(prisma: PrismaClient) {
    const role = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
    if (!role) {
      throw new BadRequestException('Role field is Missing');
    }

    const data = {
      name: "Abdijbar Ahmed",
      email: "abdijabar.ahmed@gmail.com",
      password: "$2b$10$2bhDwiPQV2Kc8IsXBXda9uDyb6m/diRQZ1hX61lamy5rzQnfWj0/O",
      username: "abdijabar080",
      roleId: role.id
    }

    const user = await prisma.user.upsert({
      where: { email: data.email },
      update: {},
      create: data
    });

    console.log("User Successfully Seeded");
    return user;
  }