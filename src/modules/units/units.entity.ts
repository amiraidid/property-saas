import { UnitStatus, UnitType } from "./units.enum";

export interface Unit {
    id?: string;
    unitNumber: string;
    rentAmount: number
    deposit: number
    sizeSqFt: number;
    bedrooms: number;
    bathrooms: number;
    floor: number;
    status: UnitStatus;
    type: UnitType;
    comment: string;
    isFurnished?: boolean
    hasBalcony?: boolean
    parkingSpaces?: number
    availableFrom?: Date
    leaseTermMonths?: number

    companyId: string;
    propertyId: string;

    createdAt?: Date;
    updatedAt?: Date;
}
