import { Inject, Injectable } from '@nestjs/common';
import type { IPermissionRepository } from './permissions.repository';
import { IPERMISSION_REPO } from './permissions.repository';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { Permissions } from './permissions.types';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { AssignRoleToPermissionsDto } from './dtos/assign-role.dto';

@Injectable()
export class PermissionService {
  constructor(
    @Inject(IPERMISSION_REPO) private readonly repo: IPermissionRepository,
  ) {}

  createPermission(dto: CreatePermissionDto) {
    return this.repo.create({ name: dto.name, action: dto.action });
  }

  createPermissions(dto: CreatePermissionDto[]) {
    return this.repo.createBulk(dto);
  }

  findOne(id: string) {
    return this.repo.findOne(id);
  }

  findAll(page: string, limit: string) {
    return this.repo.findAll(page, limit);
  }

  assignToRoles(dto: AssignRoleToPermissionsDto) {
    return this.repo.assignPermissionToRoles(dto.permissionId, dto.roleId);
  }

  update(id: string, dto: UpdatePermissionDto) {
    return this.repo.update(id, dto);
  }

  remove(id: string) {
    return this.repo.remove(id);
  }
}
