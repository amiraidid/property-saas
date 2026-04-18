import { User } from './users.entity';

export interface IUserRepository {
  create(user: User, currentId: string): Promise<User>;
  findOne(id: string): Promise<User>;
  findAll(page: string, limit: string, currentId: string): Promise<{ data: User[], total: number; page: number; limit: number }>;
  findByEmail(email: string): Promise<User>;
  update(id: string, user: User, currentId: string): Promise<User>;
  updateRefreshToken(id: string, token: string): Promise<User>;
  remove(id: string, currentId: string): Promise<{ message: string; user: User }>;
}

export const IUSER_REPOSITORY = Symbol('IUSER_REPOSITORY');
