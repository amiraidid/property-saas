import { SetMetadata } from '@nestjs/common';

export const RolesKey = 'roles';
export const Roles = (...roles: any[]) => SetMetadata(RolesKey, roles);
