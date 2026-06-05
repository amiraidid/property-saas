import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { PaymantsService } from './payments.service';
import { CreatePaymantDto } from './dto/create-paymant.dto';
import { UpdatePaymantDto } from './dto/update-paymant.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { SkipThrottle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('payments')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PaymantsController {
  constructor(private readonly paymantsService: PaymantsService) {}

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:CREATE')
  create(@Body() dto: CreatePaymantDto, @CurrentUser() current: User) {
    return this.paymantsService.create(dto, current);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:CREATE')
  createBult(@Body() dtos: CreatePaymantDto[], @CurrentUser() current: User) {
    return this.paymantsService.createBulk(dtos, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:READ')
  findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() current: User
  ) {
    return this.paymantsService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.paymantsService.findOne(id, current);
  }

  @Patch(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:UPDATE')
  update(@Param('id') id: string, @Body() dto: UpdatePaymantDto, @CurrentUser() current: User) {
    return this.paymantsService.update(id, dto, current);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.paymantsService.remove(id, current);
  }

  @Post(':id/generate-receipt')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:CREATE')
  generateReceiptFile(@Param('id') id: string, @CurrentUser() current: User) {
    return this.paymantsService.generatePaymentFile(id, current);
  }

  @Post(':id/upload-receipt')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:CREATE')
  @UseInterceptors(FileInterceptor('file'))
  uploadReceiptFile(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() current: User) {
    return this.paymantsService.uploadFile(id, file, current);
  }

  @Post(':id/remove-receipt')
  @Roles('ADMIN', 'USER')
  @Permissions('PAYMENT:READ', 'PAYMENT:CREATE')
  removeReceiptFile(@Param('id') id: string, @CurrentUser() current: User) {
    return this.paymantsService.removePaymentFile(id, current);
  }
}
