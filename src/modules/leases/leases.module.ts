import { Module } from '@nestjs/common';
import { LeasesService } from './leases.service';
import { LeasesController } from './leases.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { ILEASES_REPO } from './leases.repository';
import { LeasesRepositoryPrisma } from '../../infrastructure/database/leases.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [LeasesController],
  providers: [
    LeasesService,
    {
      provide: ILEASES_REPO,
      useClass: LeasesRepositoryPrisma
    }
  ],
})
export class LeasesModule {}
