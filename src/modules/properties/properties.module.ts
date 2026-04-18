import { Module } from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { PropertiesController } from './properties.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IPROPERTY_REPO } from './properties.repository';
import { PropertyRepositoryPrisma } from '../../infrastructure/database/property.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [PropertiesController],
  providers: [
    PropertiesService,
    {
      provide: IPROPERTY_REPO,
      useClass: PropertyRepositoryPrisma
    }
  ],
  exports: [PropertiesService]
})
export class PropertiesModule {}
