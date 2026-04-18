import { User } from "../users/users.entity";
import { Property } from "./properties.entity";

export interface IPropertyRepository {
    create(property: Property, current: User): Promise<Property>; 
    createBulk(properties: Property[], current: User): Promise<{ message: string}>; 
    findOne(id: string, current: User): Promise<Property>; 
    findAll(page: string, limit: string, current: User): Promise<{ data: Property[], total: number, page: number, limit: number}>;
    update(id: string, property: Property, current: User): Promise<Property>; 
    remove(id: string, current: User): Promise<{ message: string }>; 
}

export const IPROPERTY_REPO = Symbol("IPROPERTY_REPO");