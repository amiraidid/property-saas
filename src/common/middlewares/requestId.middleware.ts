import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
    use(req: any, res: Response, next: NextFunction) {
        req.requestId = randomUUID();
        res.setHeader('X-Request-ID', req.requestId);

        next();
    }
}