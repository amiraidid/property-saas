import { Module } from '@nestjs/common';
import { PermissionsController } from './permissions.controller';
import { PermissionService } from './permissions.service';
import { IPERMISSION_REPO } from './permissions.repository';
import { PermissionRepositoryPrisma } from '../../infrastructure/database/permission.repository.prisma';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PermissionsController],
  providers: [
    PermissionService,
    {
      provide: IPERMISSION_REPO,
      useClass: PermissionRepositoryPrisma,
    },
  ],
  exports: [PermissionService],
})
export class PermissionsModule {}
