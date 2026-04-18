import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import { PropertyType } from "../properties.enum";

export class CreatePropertyDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description: string;

    @IsString()
    @IsNotEmpty()
    address: string;

    @IsString()
    @IsNotEmpty()
    city: string;

    @IsString()
    @IsNotEmpty()
    state: string;

    @IsString()
    @IsNotEmpty()
    propertyType: PropertyType;

    @IsString()
    @IsNotEmpty()
    landLordId: string;

    @IsNotEmpty()
    @IsArray()
    amenities: string[];

    @IsNumber()
    @IsNotEmpty()
    yearBuilt: number
}
