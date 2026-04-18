import { IsString } from "class-validator";

export class LeaseApproveDto {
    @IsString()
    @IsString()
    id: string;
    
    @IsString()
    @IsString()
    status: string;

    @IsString()
    @IsString()
    comment: string;
}