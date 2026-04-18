import { IsBoolean, IsDate, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import { UnitStatus, UnitType } from "../units.enum";

export class CreateUnitDto {
    @IsString()
    @IsNotEmpty()
    unitNumber: string;

    @IsNumber()
    @IsNotEmpty()
    rentAmount: number;

    @IsNumber()
    @IsNotEmpty()
    deposit: number;

    @IsNumber()
    @IsNotEmpty()
    sizeSqFt: number;

    @IsNumber()
    @IsNotEmpty()
    bedrooms: number;

    @IsNumber()
    @IsNotEmpty()
    bathrooms: number;

    @IsNumber()
    @IsNotEmpty()
    floor: number;

    @IsNotEmpty()
    status: UnitStatus;

    @IsNotEmpty()
    type: UnitType;

    @IsString()
    @IsOptional()
    comment: string;

    @IsString()
    @IsNotEmpty()
    propertyId: string;

    @IsBoolean()
    @IsOptional()
    isFurnished: boolean;

    @IsBoolean()
    @IsOptional()
    hasBalcony: boolean;

    @IsNumber()
    @IsOptional()
    parkingSpaces: number;

    @IsDate()
    @IsOptional()
    availableFrom: Date

    @IsNumber()
    @IsOptional()
    leaseTermMonths: number
}
