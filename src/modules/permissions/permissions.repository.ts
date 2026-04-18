import { Permissions } from './permissions.types';

export interface IPermissionRepository {
  create(permission: Permissions): Promise<Permissions>;
  createBulk(permissions: Permissions[]): Promise<{ message: string }>;
  findOne(id: string): Promise<Permissions>;
  findAll(page: string, limit: string): Promise<Permissions[]>;
  assignPermissionToRoles(
    permissionId: string,
    roleId: string,
  ): Promise<Permissions>;
  update(id: string, permission: Permissions): Promise<Permissions>;
  remove(id: string): Promise<{ message: string }>;
}

export const IPERMISSION_REPO = Symbol('IPERMISSION_REPO');
