import { AppError } from "./AppError";

export class InternalServerError extends AppError {
    constructor(message: string | any) {
        super(message, 'INTERNAL_SERVER_ERROR', 500);
    }
}