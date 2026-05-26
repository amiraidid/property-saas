import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { IROLE_REPOSITORY, type IRolesRepository } from './roles.repository';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';
import { Roles } from './roles.types';
import { AssignUserToRoleDto } from './dtos/assign-user.dto';
import { BadRequestError } from '../../common/errors/BadRequestError';

@Injectable()
export class RolesService {
  constructor(
    @Inject(IROLE_REPOSITORY) private readonly repo: IRolesRepository,
  ) {}

  createRole(dto: CreateRoleDto) {
    return this.repo.create(dto);
  }

  findRole(id: string) {
    return this.repo.findOne(id);
  }

  async assignRoleToUser(dto: AssignUserToRoleDto) {
    const role = await this.findRole(dto.roleId);
    return await this.repo.assign(role.id!, dto.userId);
  }

  async findAll(page: string, limit: string) {
    return this.repo.findAll(page, limit);
  }

  async updateRole(id: string, dto: UpdateRoleDto) {
    const role = await this.findRole(id);

    const data: Roles = {
      id: role.id,
      name: dto.name || role.name,
      actions: role.actions,
      users: role.users,
      rolePermissions: role.rolePermissions,
    };

    const updated = await this.repo.update(role.id!, data);
    if (!updated) {
      throw new BadRequestError('failed to update');
    }

    return updated;
  }

  async removeRole(id: string) {
    const role = await this.findRole(id);
    return await this.repo.remove(role.id!);
  }
}
