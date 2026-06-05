import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from 'ioredis';
import { REDIS_CLIENT } from "./redis.constants";
import { RedisService } from "./redis.service";

@Global()
@Module({
    providers: [
        {
           provide: REDIS_CLIENT,
           useFactory: async (configService: ConfigService) => {
            return new Redis({
                host: configService.getOrThrow<string>('redis.host'),
                port: configService.getOrThrow<number>('redis.port')
            })
           },
           inject: [ConfigService]
        },
        RedisService
    ],
    exports: [REDIS_CLIENT, RedisService]
})

export class RedisModule {}