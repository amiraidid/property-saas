import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Put } from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('properties')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:CREATE')
  create(@Body() createPropertyDto: CreatePropertyDto, @CurrentUser() current: User) {
    return this.propertiesService.create(createPropertyDto, current);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:CREATE')
  createBulk(@Body() createPropertyDto: CreatePropertyDto[], @CurrentUser() current: User) {
    return this.propertiesService.createBulk(createPropertyDto, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:READ')
  findAll(
    @Query('page') page: string, 
    @Query('limit') limit: string, 
    @CurrentUser() current: User
  ) {
    return this.propertiesService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.propertiesService.findOne(id, current);
  }

  @Put(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:UPDATE')
  update(
    @Param('id') id: string, 
    @Body() updatePropertyDto: UpdatePropertyDto,
    @CurrentUser() current: User
  ) {
    return this.propertiesService.update(id, updatePropertyDto, current);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PROPERTY:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.propertiesService.remove(id, current);
  }
}
