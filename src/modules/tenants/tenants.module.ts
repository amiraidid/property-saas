import { Module } from "@nestjs/common";
import { TenantsController } from "./tenants.controller";
import { PrismaModule } from "../../prisma/prisma.module";
import { TenantsService } from "./tenants.service";
import { ITENANTS_REPO } from "./tenants.repository";
import { TenantsRepositoryPrisma } from "../../infrastructure/database/tenants.repository.prisma";

@Module({
    imports: [PrismaModule],
    controllers: [TenantsController],
    providers: [
        TenantsService,
        {
            provide: ITENANTS_REPO,
            useClass: TenantsRepositoryPrisma
        }
    ],
})

export class TenantModule {}