import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Put, UseInterceptors, UploadedFile } from '@nestjs/common';
import { LeasesService } from './leases.service';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../users/users.entity';
import { LeaseApproveDto } from './dto/lease-approve.dto';
import { TerminateLeaseDto } from './dto/terminate-lease.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('leases')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class LeasesController {
  constructor(private readonly leasesService: LeasesService) {}

  @Post()
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:CREATE')
  create(@Body() createLeaseDto: CreateLeaseDto, @CurrentUser() current: User) {
    return this.leasesService.create(createLeaseDto, current);
  }

  @Post('bulk')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:CREATE')
  createBulk(@Body() createLeaseDto: CreateLeaseDto[], @CurrentUser() current: User) {
    return this.leasesService.createBulk(createLeaseDto, current);
  }

  @Get()
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:READ')
  findAll(
    @Query('page') page: string, 
    @Query('limit') limit: string, 
    @CurrentUser() current: User
  ) {
    return this.leasesService.findAll(page, limit, current);
  }

  @Get(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:READ')
  findOne(@Param('id') id: string, @CurrentUser() current: User) {
    return this.leasesService.findOne(id, current);
  }

  @Put(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:UPDATE')
  update(
    @Param('id') id: string, 
    @Body() updateLeaseDto: UpdateLeaseDto, 
    @CurrentUser() current: User
  ) {
    return this.leasesService.update(id, updateLeaseDto, current);
  }

  @Post('/approve')
  @Roles('ADMIN')
  @Permissions('LEASE:APPROVE')
  approve(
    @Body() dto: LeaseApproveDto, 
    @CurrentUser() current: User
  ) {
    return this.leasesService.approve(dto, current);
  }

  @Post('/disapprove')
  @Roles('ADMIN')
  @Permissions('LEASE:APPROVE')
  disapprove(
    @Body() dto: LeaseApproveDto, 
    @CurrentUser() current: User
  ) {
    return this.leasesService.disApprove(dto, current);
  }

  @Post('/terminate')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:UPDATE')
  terminate(
    @Body() dto: TerminateLeaseDto, 
    @CurrentUser() current: User
  ) {
    return this.leasesService.terminate(dto, current);
  }

  @Post('/upload-lease/:id')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:UPDATE')
  @UseInterceptors(FileInterceptor('file'))
  uploadSignedLease(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() current: User
  ) {
    return this.leasesService.uploadDoc(id, file, current);
  }


  @Post('/remove-lease-file/:id')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:UPDATE')
  removeLeaseDoc(
    @Param('id') id: string,
    @Body() body: { fileId: string },
    @CurrentUser() current: User
  ) {
    return this.leasesService.removeDocument(id, body.fileId, current);
  }

  @Delete(':id')
  @Roles('ADMIN', 'USER')
  @Permissions('LEASE:DELETE')
  remove(@Param('id') id: string, @CurrentUser() current: User) {
    return this.leasesService.remove(id, current);
  }
}
