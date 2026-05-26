import {
  Injectable,
} from '@nestjs/common';
import { IPermissionRepository } from '../../modules/permissions/permissions.repository';
import { Permissions } from '../../modules/permissions/permissions.types';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class PermissionRepositoryPrisma implements IPermissionRepository {
  constructor(private readonly prisma: PrismaService) { }

  async create(permission: Permissions): Promise<Permissions> {
    const prm = await this.prisma.permission.findUnique({
      where: { action: permission.action },
    });
    if (prm) {
      throw new BadRequestError('Permission already Exists');
    }

    const pr = await this.prisma.permission.create({
      data: {
        name: permission.name,
        action: permission.action,
      },
    });

    if (!pr) {
      throw new BadRequestError('failed to create new permission');
    }

    return pr as Permissions;
  }

  async createBulk(permissions: Permissions[]): Promise<{ message: string; }> {
    if (permissions.length === 0) {
      throw new NotFoundError('Permission not found')
    }
    const data = await this.prisma.permission.createMany({
      data: permissions,
    });

    if (!data) {
      throw new BadRequestError('Failed to create Permissions');
    }

    return { message: "successfully created permissions" }
  }

  async findOne(id: string): Promise<Permissions> {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
    });
    if (!permission) {
      throw new NotFoundError('permission not found');
    }

    return permission as Permissions;
  }

  async findAll(page: string, limit: string): Promise<Permissions[]> {
    const pageNumber = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 10;
    const skip = (pageNumber - 1) * pageSize;

    const permissions = await this.prisma.permission.findMany({
      skip,
      take: pageSize,
    });
    if (permissions.length !== 0) {
      throw new NotFoundError('no found any permissions');
    }

    return permissions as Permissions[];
  }

  async assignPermissionToRoles(
    permissionId: string,
    roleId: string,
  ): Promise<Permissions> {
    const assignedPermissionsToRoles = await this.prisma.$transaction(
      async (tx) => {
        const role = await tx.role.findUnique({ where: { id: roleId } });
        if (!role) {
          throw new NotFoundError('role not found');
        }

        const permission = await tx.permission.findUnique({
          where: { id: permissionId },
        });
        if (!permission) {
          throw new NotFoundError('permission not found');
        }

        const assign = await tx.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: permission.id,
          },
        });

        if (!assign) {
          throw new BadRequestError(
            'failed to assign permission to the Role',
          );
        }

        return permission;
      },
    );

    return assignedPermissionsToRoles as Permissions;
  }

  async update(id: string, permission: Permissions): Promise<Permissions> {
    const prm = await this.findOne(id);
    const updatedPermission = await this.prisma.permission.update({
      where: { id: prm.id! },
      data: {
        name: permission.name,
        action: permission.action,
      },
    });

    if (!updatedPermission) {
      throw new BadRequestError('failed to update');
    }

    return updatedPermission as Permissions;
  }

  async remove(id: string): Promise<{ message: string }> {
    const permission = await this.findOne(id);
    await this.prisma.permission.delete({
      where: { id: permission.id! },
    });
    return { message: 'Successfully Removed' };
  }
}
