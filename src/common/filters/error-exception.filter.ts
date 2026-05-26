import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";

import { Request, Response } from "express";
import { AppLogger } from "../logging/logger";
import { AppError } from "../errors/AppError";
import { PinoLogger } from "nestjs-pino";


@Catch()
export class ErrorExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(ErrorExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();

    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof AppError) {
      this.logger.warn({
        message: exception.message,
        code: exception.code,
        method: request.method,
        url: request.url,
      });

      return response.status(exception.status).json({
        success: false,
        message: exception.message,
        code: exception.code,
      });
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();

      this.logger.warn({
        message: exception.message,
        method: request.method,
        url: request.url,
      });

      return response.status(status).json({
        success: false,
        ...(exception.getResponse() as object),
      });
    }

    const error = exception as Error;

    this.logger.error({
      message: error.message,
      stack: error.stack,
      method: request.method,
      url: request.url,
    });

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}