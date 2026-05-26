import { AppError } from "./AppError";

export class ConflictError extends AppError {
    constructor(message: string | 'CONFLICT_ERROR') {
        super(message, 'CONFLICT', 409);
    }
}