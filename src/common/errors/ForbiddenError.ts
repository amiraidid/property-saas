import { AppError } from "./AppError";

export class ForbiddenError extends AppError {
    constructor(message: string | 'FORBIDDEN_ERROR') {
        super(message, 'FORBIDDEN_ERROR', 403);
    }
}