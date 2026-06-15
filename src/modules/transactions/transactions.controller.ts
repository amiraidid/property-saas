import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, ParseIntPipe, Put } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';

@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) { }

  @Post()
  @Permissions('TRANSACTION:CREATE')
  @Roles('ADMIN')
  create(@Body() dto: CreateTransactionDto, @CurrentUser() current: User) {
    return this.transactionsService.create(dto, current);
  }

  @Get()
  @Permissions('TRANSACTION:READ')
  @Roles('ADMIN', 'USER')
  findAll(
    @Query('page', ParseIntPipe) page: number,
    @Query('limit', ParseIntPipe) limit: number,
    @CurrentUser() current: User
  ) {
    return this.transactionsService.findAll(page, limit, current);
  }

  @Get(':id')
  @Permissions('TRANSACTION:READ')
  @Roles('ADMIN', 'USER')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.transactionsService.findOne(id, current);
  }

  @Put(':id')
  @Permissions('TRANSACTION:UPDATE')
  @Roles('ADMIN')
  update(@Param('id') id: string,
    @Body() dto: UpdateTransactionDto,
    @CurrentUser() current: User
  ) {
    return this.transactionsService.update(id, dto, current);
  }

  @Delete(':id')
  @Permissions('TRANSACTION:DELETE')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.transactionsService.remove(id, current);
  }
}
