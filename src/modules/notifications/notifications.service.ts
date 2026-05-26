import { Inject, Injectable } from '@nestjs/common';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import type { INotificationRepository } from './notification.repository';
import { INOTIFICATION_REPO } from './notification.repository';
import { User } from '../users/users.entity';
import { Notification } from './notifications.entity';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ForbiddenError } from '../../common/errors/ForbiddenError';

@Injectable()
export class NotificationsService {
  constructor(@Inject(INOTIFICATION_REPO) private readonly notificationRepo: INotificationRepository) {}
  create(dto: CreateNotificationDto, current: User) {
    if (!current.companyId) {
      throw new ForbiddenError('Forbidden Resource')
    }
    const data: Notification = {
      content: dto.content,
      type: dto.type,
      userId: dto.userId,
      companyId: current.companyId,
      isRead: false
    }

    return this.notificationRepo.create(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.notificationRepo.findAll(page, limit, current);
  }

  findOne(id: string, current: User) {
    return this.notificationRepo.findOne(id, current);
  }

  async update(id: string, dto: UpdateNotificationDto, current: User) {
    const notification = await this.findOne(id, current);
    if(!notification || !notification.id) throw new NotFoundError('notification not found');
    const data: Notification = {
      content: dto.content || notification.content,
      type: dto.type || notification.type,
      userId: dto.userId || notification.userId,
      companyId: current.companyId || notification.companyId,
      isRead: false || notification.isRead,
    }

    return this.notificationRepo.update(id, data, current)
  }

  async remove(id: string, current: User) {
    const notification = await this.findOne(id, current);
    if(!notification || !notification.id) throw new NotFoundError('notification not found');
    return this.notificationRepo.remove(notification.id, current)
  }
}
