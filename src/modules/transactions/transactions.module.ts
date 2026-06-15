import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { TRANSACTION_REPO } from './transaction.repository';
import { TransactionRepositoryPrisma } from '../../infrastructure/database/transactions.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [TransactionsController],
  providers: [
    TransactionsService,
    {
      provide: TRANSACTION_REPO,
      useClass: TransactionRepositoryPrisma,
    }
  ],
})
export class TransactionsModule {}
