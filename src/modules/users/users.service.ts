import {Inject, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dtos/create-user.dto';
import { UpdateUserDto } from './dtos/update-user.dto';
import { IUSER_REPOSITORY, type IUserRepository } from './users.repository';
import { User } from './users.entity';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class UsersService {
  constructor(
    @Inject(IUSER_REPOSITORY)
    private readonly repo: IUserRepository,
  ) {}

  async create(data: CreateUserDto, current: User) {
    const { name, email, password, companyId, roleId } = data;
    const usname = name.split(' ')[0] + Math.floor(Math.random() * 1000);

    const u:User = { name, username: usname, email, password, companyId, roleId};

    const user = await this.repo.create(u, current);
    return user;
  }

  async findOne(id: string) {
    const u = await this.repo.findOne(id);
    if (!u) {
      throw new NotFoundError('user not found');
    }

    return u;
  }

  findbyEmail(email: string) {
    return this.repo.findByEmail(email);
  }

  findAll(page: string, limit: string, current: User) {
    return this.repo.findAll(page, limit, current);
  }

  async update(id: string, dto: UpdateUserDto, current: User) {
    const user = await this.findOne(id);
    if (!user || !user.id) {
      throw new NotFoundError('user not found')
    }

    const data: User = {
      name: dto.name || user.name,
      username: dto.username || user.username,
      email: dto.email || user.email,
      password: user.password,
      companyId: user.companyId,
      roleId: user.roleId,
    };
    
    const update_user = await this.repo.update(user.id, data, current);

    if (!update_user) {
      throw new BadRequestError('Failed to update this user');
    }

    return update_user;
  }

  async removeRefreshTokes(userId: string) {
    const user = await this.findOne(userId);
    if (!user || !user.id) {
      throw new NotFoundError('user not found')
    }
    return this.repo.updateRefreshToken(user.id, '');
  }

  async refresh(id: string, dto: string) {
    const user = await this.findOne(id);

    if (!user || !user.id) {
      throw new NotFoundError('user not found')
    }

    const u = {
      ...user,
      refreshToken: dto,
    };

    return this.repo.updateRefreshToken(user.id, u.refreshToken);
  }

  async remove(id: string, current: User) {
    const user = await this.findOne(id);
    
    if (!user || !user.id) {
      throw new NotFoundError('user not found')
    }

    const remove_user = await this.repo.remove(user.id, current);

    if (!remove_user) {
      throw new BadRequestError('Failed to update this user');
    }

    return { message: 'successfully removed', remove_user };
  }
}
