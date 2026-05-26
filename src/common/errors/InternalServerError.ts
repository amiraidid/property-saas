import { AppError } from "./AppError";

export class InternalServerError extends AppError {
    constructor(message: string | 'INTERNAL_SERVER_ERROR') {
        super(message, 'INTERNAL_SERVER_ERROR', 500);
    }
}