import { AppError } from "./AppError";

export class UnauthorizedError extends AppError {
    constructor(message: string | 'UNAUTHORIZED_ERROR') {
        super(message, 'UNAUTHORIZED_ERROR', 404);
    }
}