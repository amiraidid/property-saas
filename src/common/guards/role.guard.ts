import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { RolesKey } from '../decorators/roles.decorator';
import { Roles } from '../../modules/roles/roles.types';

enum Role {
  SUPER_ADMIN,
  ADMIN,
  USER,
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride(RolesKey, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const { user } = request;

    const hasRole = requiredRoles.some(
      (role: string) => role === user?.role?.name,
    );

    return hasRole;
  }
}
