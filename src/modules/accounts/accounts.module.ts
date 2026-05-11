import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IACCOUNTS_REPO } from './accounts.repository';
import { AccountsRepositoryPrisma } from '../../infrastructure/database/accounts.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [AccountsController],
  providers: [
    AccountsService,
    {
      provide: IACCOUNTS_REPO,
      useClass: AccountsRepositoryPrisma
    }
  ],
  exports: [AccountsService]
})
export class AccountsModule {}
