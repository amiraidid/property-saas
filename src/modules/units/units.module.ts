import { Module } from '@nestjs/common';
import { UnitsService } from './units.service';
import { UnitsController } from './units.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IUNITS_REPO } from './units.repository';
import { UnitsRepositoryPrisma } from '../../infrastructure/database/units.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [UnitsController],
  providers: [
    UnitsService,
    {
      provide: IUNITS_REPO,
      useClass: UnitsRepositoryPrisma
    }
  ],
  exports: [UnitsService]
})
export class UnitsModule {}
