import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { PermissionService } from './permissions.service';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { AssignRoleToPermissionsDto } from './dtos/assign-role.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('permissions')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PermissionsController {
  constructor(private readonly permissionService: PermissionService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:CREATE')
  create(@Body() body: CreatePermissionDto) {
    return this.permissionService.createPermission(body);
  }

  @Post('bulk')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:CREATE')
  createBulk(@Body() body: CreatePermissionDto[]) {
    return this.permissionService.createPermissions(body);
  }

  @Post('assign')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:ASSIGN')
  addPermissionToRoles(@Body() body: AssignRoleToPermissionsDto) {
    return this.permissionService.assignToRoles(body);
  }

  @Get('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:READ')
  findPermission(@Param('id') id: string) {
    return this.permissionService.findOne(id);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:READ')
  fetchPermissions(@Query('page') page: string, @Query('limit') limit: string) {
    return this.permissionService.findAll(page, limit)
  }

  @Put('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:UPDATE')
  updatePermission(@Param('id') id: string, @Body() body: UpdatePermissionDto) {
    return this.permissionService.update(id, body);
  }

  @Delete('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('PERMISSION:DELETE')
  removePermission(@Param('id') id: string) {
    return this.permissionService.remove(id);
  }
}