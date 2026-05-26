import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Put } from '@nestjs/common';
import { LandlordsService } from './landlords.service';
import { CreateLandlordDto } from './dto/create-landlord.dto';
import { UpdateLandlordDto } from './dto/update-landlord.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('landlords')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class LandlordsController {
  constructor(private readonly landlordsService: LandlordsService) { }

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:CREATE')
  create(@Body() createLandlordDto: CreateLandlordDto, @CurrentUser() user: User) {
    return this.landlordsService.create(createLandlordDto, user);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:CREATE')
  createBulk(@Body() createLandlordDto: CreateLandlordDto[], @CurrentUser() user: User) {
    return this.landlordsService.createBulk(createLandlordDto, user);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:READ')
  findAll(@Query('page') page: string, @Query('limit') limit: string, @CurrentUser() user: User) {
    return this.landlordsService.findAll(page, limit, user);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:READ')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.landlordsService.findOne(id, user);
  }

  @Put(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:UPDATE')
  update(@Param('id') id: string, @Body() updateLandlordDto: UpdateLandlordDto, @CurrentUser() user: User) {
    return this.landlordsService.update(id, updateLandlordDto, user);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LANDLORD:DELETE')
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.landlordsService.remove(id, user);
  }
}
