import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Put, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('notifications')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('NOTIFICATION:CREATE')
  create(@Body() dto: CreateNotificationDto, @CurrentUser() current: User) {
    return this.notificationsService.create(dto, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('NOTIFICATION:READ')
  findAll(@Query('page') page: string, @Query('limit') limit: string, @CurrentUser() current: User) {
    return this.notificationsService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('NOTIFICATION:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.notificationsService.findOne(id, current);
  }

  @Put(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('NOTIFICATION:UPDATE')
  update(@Param('id') id: string, @Body() dto: UpdateNotificationDto, @CurrentUser() current: User) {
    return this.notificationsService.update(id, dto, current);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('NOTIFICATION:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.notificationsService.remove(id, current);
  }
}
