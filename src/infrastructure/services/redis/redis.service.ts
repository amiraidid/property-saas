import { Inject, Injectable } from "@nestjs/common";
import Redis from "ioredis";
import { REDIS_CLIENT } from "./redis.constants";

@Injectable()
export class RedisService {
    constructor(@Inject(REDIS_CLIENT) private redis: Redis ) {}

    async get(key: string) {
        return this.redis.get(key);
    }

    async set(key: string, value: string, ttl?: number) {
        if (ttl) {
            return this.redis.set(key, value, 'EX', ttl)
        }

        return this.redis.set(key, value)
    }

    async del(key: string) {
        return this.redis.del(key);
    }
}