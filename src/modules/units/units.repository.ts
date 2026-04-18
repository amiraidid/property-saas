import { User } from "../users/users.entity";
import { Unit } from "./units.entity";

export interface IUnitsRepository {
    create(unit: Unit, current: User): Promise<Unit>;
    createBulk(units: Unit[], current: User): Promise<{ message: string }>;
    findOne(id: string, current: User): Promise<Unit>;
    findAll(page: string, limit: string, current: User): Promise<{ data: Unit[], total: number, page: number, limit: number }>;
    update(id: string, unit: Unit, current: User): Promise<Unit>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const IUNITS_REPO = Symbol('IUNITS_REPO');