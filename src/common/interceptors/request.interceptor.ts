import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { randomUUID } from "crypto";
import { Request } from "express";
import { Observable, tap } from "rxjs";

@Injectable()
export class RequestInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler<any>): Observable<any> {

        const request = context.switchToHttp().getRequest<Request>();
        // const requestInfo = {
        //     requestId: request.headers['x-request-id'],
        //     ip: request.ip,
        //     method: request.method,
        //     url: request.originalUrl,
        //     userAgent: request.headers['user-agent'],

        //     host: request.hostname,
        //     protocol: request.protocol,

        //     referer: request.headers['referer'],
        //     origin: request.headers['origin'],

        //     contentType: request.headers['content-type'],

        //     timestamp: new Date().toISOString(),
        // };

        const start = Date.now();

        return next.handle().pipe(
            tap(() => {
                const duration = Date.now() - start;

                console.log({
                    method: request.method,
                    url: request.originalUrl,
                    duration: `${duration}ms`,
                });
            }),
        );
    }
}