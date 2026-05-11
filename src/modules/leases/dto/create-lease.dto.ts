import { IsDate, IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { LeaseStatus } from "../leases.enum";

export class CreateLeaseDto {
    @IsDateString()
    @IsNotEmpty()
    startDate: string;

    @IsDateString()
    @IsNotEmpty()
    endDate: string;

    @IsString()
    @IsNotEmpty()
    unitId: string;

    @IsString()
    @IsNotEmpty()
    tenantId: string;

    @IsString()
    @IsOptional()
    comment: string;
}
