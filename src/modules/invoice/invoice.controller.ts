import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Put, UseInterceptors, UploadedFile } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('invoice')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) { }

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('INVOICE:CREATE')
  create(@Body() dto: CreateInvoiceDto, @CurrentUser() current: User) {
    return this.invoiceService.create(dto, current);
  }

  @Post('/bulk')
  @Roles('ADMIN')
  @Permissions('INVOICE:CREATE')
  createBulk(@Body() dtos: CreateInvoiceDto[], @CurrentUser() current: User) {
    return this.invoiceService.createBulk(dtos, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('INVOICE:READ')
  findAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() current: User
  ) {
    return this.invoiceService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('INVOICE:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.invoiceService.findOne(id, current);
  }

  @Put(':id')
  @Roles('ADMIN')
  @Permissions('INVOICE:UPDATE')
  update(@Param('id') id: string, @Body() dto: UpdateInvoiceDto, @CurrentUser() current: User) {
    return this.invoiceService.update(id, dto, current);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @Permissions('INVOICE:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.invoiceService.remove(id, current);
  }

  @Post(':id')
  @Roles('ADMIN', 'USER')
  @UseInterceptors(FileInterceptor('file'))
  @Permissions('INVOICE:UPDATE')
  uploadFile(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() current: User) {
    return this.invoiceService.uploadFile(id, file, current);
  }

  @Post(':id/file/:fileId')
  @Roles('ADMIN', 'USER')
  @Permissions('INVOICE:UPDATE')
  removeFile(@Param('id') id: string, @Param('fileId') fileId: string, @CurrentUser() current: User) {
    return this.invoiceService.removeFile(id, fileId, current);
  }
}
