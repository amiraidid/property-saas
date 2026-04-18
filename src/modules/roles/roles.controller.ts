import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';
import { AssignUserToRoleDto } from './dtos/assign-user.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:CREATE')
  createPost(@Body() body: CreateRoleDto) {
    return this.rolesService.createRole(body);
  }

  @Get('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:READ')
  find(@Param('id') id: string) {
    return this.rolesService.findRole(id);
  }

  @Post('/assign')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:ASSIGN')
  assignRole(@Body() body: AssignUserToRoleDto) {
    return this.rolesService.assignRoleToUser(body);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:READ')
  fetch(@Query('page') page: string, @Query('limit') limit: string) {
    return this.rolesService.findAll(page, limit);
  }

  @Put('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:UPDATE')
  update(@Param('id') id: string, @Body() body: UpdateRoleDto) {
    return this.rolesService.updateRole(id, body);
  }

  @Delete('/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('ROLE:DELETE')
  remove(@Param('id') id: string) {
    return this.rolesService.removeRole(id);
  }
}
