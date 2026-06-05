import { User } from './users.entity';

export interface IUserRepository {
  create(user: User, current: User): Promise<User>;
  findOne(id: string): Promise<User>;
  findAll(page: string, limit: string, current: User): Promise<{ data: User[], total: number; page: number; limit: number }>;
  findByEmail(email: string): Promise<User>;
  update(id: string, user: User, current: User): Promise<User>;
  updateRefreshToken(id: string, token: string): Promise<User>;
  remove(id: string, current: User): Promise<{ message: string; user: User }>;
}

export const IUSER_REPOSITORY = Symbol('IUSER_REPOSITORY');
