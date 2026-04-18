import { IsNotEmpty, IsString } from "class-validator";

export class TerminateLeaseDto {
    @IsString()
    @IsNotEmpty()
    id: string;

    @IsString()
    @IsNotEmpty()
    comment: string;
}