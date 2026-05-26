import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IRolesRepository } from '../../modules/roles/roles.repository';
import { Roles } from '../../modules/roles/roles.types';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class RolesRepositoryPrisma implements IRolesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(role: Roles): Promise<Roles> {
    const r = await this.prisma.role.create({
      data: {
        name: role.name,
      },
    });

    if (!r) {
      throw new BadRequestError('Failed to create a Role');
    }

    return r;
  }

  async assign(roleId: string, userId: string): Promise<Roles> {
    const addRoleToUser = await this.prisma.$transaction(async (tx) => {
      const r = await tx.role.findUnique({ where: { id: roleId } });
      if (!r) {
        throw new NotFoundError('role not found');
      }

      const u = await tx.user.findUnique({
        where: { id: userId },
        include: { role: true },
      });
      if (!u) {
        throw new NotFoundError('user not found');
      }

      await tx.user.update({
        where: { id: u.id },
        data: {
          roleId: r.id,
        },
      });

      return r;
    });

    return addRoleToUser;
  }

  async findOne(id: string): Promise<Roles> {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) {
      throw new NotFoundError('role not found');
    }

    return role;
  }

  async findAll(page: string, limit: string): Promise<Roles[]> {
    const take = Math.max(1, parseInt(limit));
    const skip = Math.max(0, (Math.max(1, parseInt(page)) - 1) * take);

    const roles = await this.prisma.role.findMany({
      take,
      skip,
    });

    if (!roles || roles.length === 0) {
      throw new NotFoundError('roles not found');
    }

    return roles;
  }

  async update(id: string, role: Roles): Promise<Roles> {
    const r = await this.findOne(id);
    const updateRole = await this.prisma.role.update({
      where: { id: r.id },
      data: {
        name: role.name,
      },
    });

    if (!updateRole) {
      throw new BadRequestError('Failed to update this role');
    }

    return updateRole;
  }

  async remove(id: string): Promise<Roles> {
    const role = await this.findOne(id);
    return this.prisma.role.delete({ where: { id: role.id } });
  }
}
