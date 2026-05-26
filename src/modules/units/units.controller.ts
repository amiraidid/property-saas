import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Put } from '@nestjs/common';
import { UnitsService } from './units.service';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('units')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) { }

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:CREATE')
  create(@Body() createUnitDto: CreateUnitDto, @CurrentUser() current: User) {
    return this.unitsService.create(createUnitDto, current);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:CREATE')
  createBulk(@Body() createUnitDto: CreateUnitDto[], @CurrentUser() current: User) {
    return this.unitsService.createBulk(createUnitDto, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:READ')
  findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() current: User
  ) {
    return this.unitsService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.unitsService.findOne(id, current);
  }

  @Put(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:UPDATE')
  update(
    @Param('id') id: string,
    @Body() updateUnitDto: UpdateUnitDto,
    @CurrentUser() current: User
  ) {
    return this.unitsService.update(id, updateUnitDto, current);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('UNIT:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.unitsService.remove(id, current);
  }
}
