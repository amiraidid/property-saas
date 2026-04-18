import { Module } from '@nestjs/common';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { IROLE_REPOSITORY } from './roles.repository';
import { RolesRepositoryPrisma } from '../../infrastructure/database/roles.repository.prisma';
import { PrismaModule } from '../../prisma/prisma.module';
import { RolesGuard } from '../../common/guards/role.guard';

@Module({
  imports: [PrismaModule],
  controllers: [RolesController],
  providers: [
    RolesService,
    RolesGuard,
    {
      provide: IROLE_REPOSITORY,
      useClass: RolesRepositoryPrisma,
    },
  ],
  exports: [RolesService],
})
export class RolesModule {}
