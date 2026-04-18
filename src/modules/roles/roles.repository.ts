import { Roles } from './roles.types';

export interface IRolesRepository {
  create(role: Roles): Promise<Roles>;
  assign(roleId: string, userId: string): Promise<Roles>;
  findOne(id: string): Promise<Roles>;
  findAll(page: string, limit: string): Promise<Roles[]>;
  update(id: string, role: Roles): Promise<Roles>;
  remove(id: string): Promise<Roles>;
}

export const IROLE_REPOSITORY = Symbol('IROLE_REPOSITORY');
