import { AppError } from "./AppError";

export class NotFoundError extends AppError {
    constructor(message: string | 'NOT_FOUND_ERROR') {
        super(message, 'NOT_FOUND', 404);
    }
}