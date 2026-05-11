import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { INOTIFICATION_REPO } from './notification.repository';
import { NotificationRepositoryPrisma } from '../../infrastructure/database/notification.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    {
      provide: INOTIFICATION_REPO,
      useClass: NotificationRepositoryPrisma
    }
  ],
  exports: [NotificationsService]
})
export class NotificationsModule {}
