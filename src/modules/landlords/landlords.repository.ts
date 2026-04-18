import { User } from "../users/users.entity";
import { Landlord } from "./landlords.entity";

export interface ILandlordRepository {
    create(landlord: Landlord, current: User): Promise<Landlord>;
    createBulk(landlord: Landlord[], current: User): Promise<{ message: string }>;
    update(id: string, landlord: Landlord, current: User): Promise<Landlord>;
    findOne(id: string, current: User): Promise<Landlord>;
    findAll(page: string, limit: string, current: User): Promise<{ data: Landlord[], total: number, page: number, limit: number}>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const ILANDLORD_REPO = Symbol("ILANDLORD_REPO")