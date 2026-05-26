import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IUserRepository } from '../../modules/users/users.repository';
import { User } from '../../modules/users/users.entity';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ForbiddenError } from '../../common/errors/ForbiddenError';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class UsersRepositoryPrisma implements IUserRepository {
  constructor(private readonly prisma: PrismaService) { }

  async create(user: User, currentId: string): Promise<User> {
    const createdUser = await this.prisma.$transaction(async (tx) => {

      const current = await tx.user.findUnique({
        where: { id: currentId },
        include: { role: true, company: true }
      });

      const u = await tx.user.findUnique({ where: { email: user.email } });
      if (u) throw new BadRequestError('user with this email already exist');

      const role = await tx.role.findFirst({ where: { name: 'USER' } })

      if (!current?.companyId && current?.role?.name !== 'SUPER_ADMIN') {
        throw new ForbiddenError('current user has no company')
      }

      if (current.role?.name === 'SUPER_ADMIN') {
        if (!user.companyId) {
          throw new BadRequestError("Provide a company Id")
        } else {
          return tx.user.create({
            data: {
              ...user,
              companyId: user.companyId,
              roleId: user.roleId ?? role?.id,
            }
          })
        }
      } else {
        return tx.user.create({
          data: {
            ...user,
            companyId: current.companyId,
            roleId: user.roleId ?? role?.id ?? (() => { throw new BadRequestError('Role ID is missing'); })()
          }
        })
      }

    });

    return createdUser as unknown as User;
  }

  async findOne(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundError('user not found');
    }

    return {
      ...user,
    } as unknown as User;
  }

  async findByEmail(email: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundError('user not found');
    }

    return {
      ...user,
    } as unknown as User;
  }

  async findAll(page: string, limit: string, currentId: string):
    Promise<{ data: User[], total: number; page: number; limit: number }> {

    const user = await this.prisma.user.findUnique({ where: { id: currentId }, include: { role: true } });
    if (!user) throw new NotFoundError('user not found');
    if (!user.companyId || user.role?.name !== 'SUPER_ADMIN') {
      throw new ForbiddenError("sorry, you don\\'t have the permisssion to access this resource")
    }

    const p = parseInt(page) || 1;
    const l = parseInt(limit) || 10;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { companyId: user.companyId },
        take: l,
        skip: (p - 1) * l,
        orderBy: { createdAt: 'desc' },
      }),

      this.prisma.user.count({
        where: { companyId: user.companyId }
      }),
    ]);

    return {
      data: data.map((usr) => ({
        ...usr,
        companyId: usr.companyId ?? user.companyId
      })) as User[],
      total,
      page: p,
      limit: l,
    }
  }

  async update(id: string, user: User, currentId: string): Promise<User> {

    const current = await this.prisma.user.findUnique({ where: { id: currentId }, include: { role: true } });
    if (!current) throw new NotFoundError('user not found');

    if (!current.companyId || current.role?.name !== 'SUPER_ADMIN') throw new ForbiddenError("sorry, you don\\'t have the permisssion to access this resource")


    const update_user = await this.prisma.user.update({
      where: { id, companyId: current.companyId },
      data: {
        ...user,
      },
      include: { role: true },
    });

    if (!update_user) {
      throw new BadRequestError('Failed to update this user');
    }

    return {
      ...update_user,
    } as unknown as User;
  }

  async updateRefreshToken(id: string, token: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundError('user not found');
    }

    const u = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: token,
      },
    });

    return u as unknown as User;
  }

  async remove(id: string, currentId: string): Promise<{ message: string; user: User }> {

    const current = await this.prisma.user.findUnique({ where: { id: currentId }, include: { role: true } });
    if (!current) throw new NotFoundError('user not found');
    if (!current.companyId || current.role?.name !== 'SUPER_ADMIN') {
      throw new ForbiddenError("sorry, you don\\'t have the permisssion to access this resource")
    }

    const user = await this.findOne(id);

    const remove_user = await this.prisma.user.delete({ where: { id, companyId: current.companyId } });
    if (!remove_user) {
      throw new BadRequestError('Failed to update this user');
    }

    return { message: 'successfully removed', user };
  }
}
