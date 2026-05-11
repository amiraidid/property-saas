import { PropertyType } from "./properties.enum";

export interface Property {
    id?: string;
    name: string;
    description: string;
    address: string;
    city: string;
    state: string;
    propertyType: PropertyType;
    companyId: string;
    landLordId: string;
    amenities: string[];
    yearBuilt: number
    createdAt?: Date
    updatedAt?: Date
}