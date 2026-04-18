import { IsDate, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { LeaseStatus } from "../leases.enum";

export class CreateLeaseDto {
    @IsDate()
    @IsNotEmpty()
    startDate: Date;

    @IsDate()
    @IsNotEmpty()
    endDate: Date;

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
