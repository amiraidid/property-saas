import { Injectable } from '@nestjs/common';
import { IUserRepository } from '../../modules/users/users.repository';
import { User } from '../../modules/users/users.entity';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ForbiddenError } from '../../common/errors/ForbiddenError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { RedisService } from '../services/redis/redis.service';

@Injectable()
export class UsersRepositoryPrisma implements IUserRepository {
  constructor(
    private readonly prisma: PrismaService,
    private redisService: RedisService
  ) { }

  async create(user: User, current: User): Promise<User> {
    const createdUser = await this.prisma.$transaction(async (tx) => {

      const c = await tx.user.findUnique({
        where: { id: current.id },
        include: { role: true, company: true }
      });

      const u = await tx.user.findUnique({ where: { email: user.email } });
      if (u) throw new BadRequestError('user with this email already exist');

      const role = await tx.role.findFirst({ where: { name: 'USER' } })

      if (!c?.companyId && c?.role?.name !== 'SUPER_ADMIN') {
        throw new ForbiddenError('current user has no company')
      }

      if (c.role?.name === 'SUPER_ADMIN') {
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
    const cacheKey = `user-${id}`;
    const cachedUser = await this.redisService.get(cacheKey)
    if (cachedUser) {
      return JSON.parse(cachedUser) as User;
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundError('user not found');
    }
    await this.redisService.set(cacheKey, JSON.stringify(user), 6000)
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

  async findAll(page: string, limit: string, current: User):
    Promise<{ data: User[], total: number; page: number; limit: number }> {
    


    const user = await this.prisma.user.findUnique({ where: { id: current.id }, include: { role: true } });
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

  async update(id: string, user: User, current: User): Promise<User> {

    const u = await this.prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!u) throw new NotFoundError('user not found');
    const role = await this.prisma.role.findUnique({ where: { id: current.roleId } });
    const isSuperAdmin = role?.name === 'SUPER_ADMIN';
    const isAdminSameCompany =
      role?.name === 'ADMIN' && current.companyId === u.companyId;
    const isUserItSelf = u.id === current.id;
    
    if (!isSuperAdmin || !isAdminSameCompany || !isUserItSelf) {
      throw new BadRequestError('Not allowed to update this user');
    }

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

  async remove(id: string, current: User): Promise<{ message: string; user: User }> {

    const cu = await this.prisma.user.findUnique({ where: { id: current.id }, include: { role: true } });
    if (!cu) throw new NotFoundError('user not found');
    if (!cu.companyId || cu.role?.name !== 'SUPER_ADMIN') {
      throw new ForbiddenError("sorry, you don\\'t have the permisssion to access this resource")
    }

    const user = await this.findOne(id);

    const remove_user = await this.prisma.user.delete({ where: { id, companyId: cu.companyId } });
    if (!remove_user) {
      throw new BadRequestError('Failed to update this user');
    }

    return { message: 'successfully removed', user };
  }
}
