import { Module } from '@nestjs/common';
import { PaymantsService } from './payments.service';
import { PaymantsController } from './payments.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IPAYMENTS_REPO } from './payments.repository';
import { PaymentsRepositoryPrisma } from '../../infrastructure/database/payments.repository.prisma';
import { InvoiceModule } from '../invoice/invoice.module';

@Module({
  imports: [PrismaModule, InvoiceModule],
  controllers: [PaymantsController],
  providers: [
    PaymantsService,
    {
      provide: IPAYMENTS_REPO,
      useClass: PaymentsRepositoryPrisma
    }
  ],
})
export class PaymantsModule {}
