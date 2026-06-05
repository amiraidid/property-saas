import { Controller, Get, Query } from "@nestjs/common";
import { RedisService } from "./infrastructure/services/redis/redis.service";

@Controller('app')
export class AppController {
    constructor(private readonly redisService: RedisService) { }

    @Get()
    async getKey(@Query('key') key: string) {
        return this.redisService.get(key)
    }
}