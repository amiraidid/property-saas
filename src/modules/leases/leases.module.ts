import { Module } from '@nestjs/common';
import { LeasesService } from './leases.service';
import { LeasesController } from './leases.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { ILEASES_REPO } from './leases.repository';
import { LeasesRepositoryPrisma } from '../../infrastructure/database/leases.repository.prisma';
import { CloudinaryModule } from '../../infrastructure/services/cloudinary/cloudinary.module';
import { PdfModule } from '../../infrastructure/services/pdf/pdf.module';
import { LeaseCreatedEvent } from '../notifications/events/lease-created.event';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, CloudinaryModule, PdfModule, NotificationsModule],
  controllers: [LeasesController],
  providers: [
    LeasesService,
    LeaseCreatedEvent,
    {
      provide: ILEASES_REPO,
      useClass: LeasesRepositoryPrisma
    }
  ],
})
export class LeasesModule {}
