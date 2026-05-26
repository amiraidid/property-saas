import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle, Throttle } from '@nestjs/throttler';

@Controller('accounts')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @Roles('ADMIN')
  @SkipThrottle({ default: true })
  @Throttle({ default: { ttl: 3000, limit: 10 } })
  @Permissions('ACCOUNT:CREATE')
  create(@Body() dto: CreateAccountDto, @CurrentUser() current: User) {
    return this.accountsService.create(dto, current);
  }

  @Post('bulk')
  @SkipThrottle({ default: true })
  @Throttle({ default: { ttl: 3000, limit: 10 } })
  @Roles('ADMIN')
  @Permissions('ACCOUNT:CREATE')
  createBulk(@Body() dto: CreateAccountDto, @CurrentUser() current: User) {
    return this.accountsService.create(dto, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('ACCOUNT:READ')
  findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() current: User
  ) {
    return this.accountsService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('ACCOUNT:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.accountsService.findOne(id, current);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @Permissions('ACCOUNT:UPDATE')
  update(@Param('id') id: string, @Body() dto: UpdateAccountDto, @CurrentUser() current: User) {
    return this.accountsService.update(id, dto, current);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @Permissions('ACCOUNT:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.accountsService.remove(id, current);
  }
}
