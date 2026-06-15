import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient<Prisma.PrismaClientOptions, 'query' | 'warn' | 'error'>
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  // constructor() {
  //   super({
  //     log: [
  //       { emit: 'event', level: 'query' },
  //       { emit: 'stdout', level: 'warn' },
  //       { emit: 'stdout', level: 'error' },
  //     ],
  //   });

  //   this.$on('query', (event: Prisma.QueryEvent) => {
  //     this.logger.log(
  //       `[${event.duration}ms] ${event.query} | params: ${event.params}`,
  //     );
  //   });
  // }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
