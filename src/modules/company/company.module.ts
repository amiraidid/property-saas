import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { CompanyController } from "./company.controller";
import { CompanyService } from "./company.service";
import { ICOMPANY_REPO } from "./company.repository";
import { CompanyRepositoryPrisma } from "../../infrastructure/database/company.repository.prisma";

@Module({
    imports: [PrismaModule],
    controllers: [CompanyController],
    providers: [
        CompanyService,
        {
            provide: ICOMPANY_REPO,
            useClass: CompanyRepositoryPrisma
        }
    ]
})

export class CompanyModule { }