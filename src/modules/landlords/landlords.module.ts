import { Module } from '@nestjs/common';
import { LandlordsService } from './landlords.service';
import { LandlordsController } from './landlords.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { ILANDLORD_REPO } from './landlords.repository';
import { LandlordRepositoryPrisma } from '../../infrastructure/database/landlord.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [LandlordsController],
  providers: [
    LandlordsService,
    {
      provide: ILANDLORD_REPO,
      useClass: LandlordRepositoryPrisma
    }, 
  ],
})
export class LandlordsModule { }
