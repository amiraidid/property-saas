import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { PaymentMethodService } from './payment-method.service';
import { CreatePaymentMethodDto } from './dto/create-paymant-method.dto';
import { UpdatePaymentMethodDto } from './dto/update-paymant-method.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('payment-method')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PaymentMethodController {
  constructor(private readonly paymentMethodService: PaymentMethodService) { }

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT_METHOD:CREATE')
  create(@Body() dto: CreatePaymentMethodDto, @CurrentUser() current: User) {
    return this.paymentMethodService.create(dto, current);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT_METHOD:CREATE')
  createBulk(@Body() dto: CreatePaymentMethodDto[], @CurrentUser() current: User) {
    return this.paymentMethodService.createBulk(dto, current);
  }

  @Get()
  @Roles('ADMIN')
  @Permissions('PAYMENT_METHOD:READ')
  findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() current: User
  ) {
    return this.paymentMethodService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN')
  @Permissions('PAYMENT_METHOD:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.paymentMethodService.findOne(id, current);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @Permissions('PAYMENT_METHOD:UPDATE')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentMethodDto,
    @CurrentUser() current: User
  ) {
    return this.paymentMethodService.update(id, dto, current);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @Permissions('PAYMENT_METHOD:DELETE')
  remove(@Param('id') id: string,  @CurrentUser() current: User) {
    return this.paymentMethodService.remove(id, current);
  }
}
