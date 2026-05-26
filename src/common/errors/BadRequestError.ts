import { AppError } from "./AppError";

export class BadRequestError extends AppError {
    constructor(message: string | 'BAD_REQUEST_ERROR') {
        super(message, 'BAD_REQUEST', 400);
    }
}