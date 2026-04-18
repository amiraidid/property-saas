import { User } from "../users/users.entity";
import { Tenants } from "./tenants.entity"

export interface ITenantRepository {
    create(tenant: Tenants, current: User): Promise<Tenants>;
    createBulk(tenants: Tenants[], current: User): Promise<{ message: string }>;
    findOne(id: string, current: User): Promise<Tenants>;
    findAll(page: string, limit: string, current: User): Promise<{ data: Tenants[]; total: number; page: number; limit: number }>;
    update(id: string, tenant: Tenants, current: User): Promise<Tenants>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const ITENANTS_REPO = Symbol("ITENANTS_REPO")