import { Module } from '@nestjs/common';
import { PaymentMethodService } from './payment-method.service';
import { PaymentMethodController } from './payment-method.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IPAYMENTMETHOD_REPO } from './payment-method.repository';
import { PaymentMethodRepositoryPrisma } from '../../infrastructure/database/payment-method.repository.prisma';

@Module({
  imports: [PrismaModule],
  controllers: [PaymentMethodController],
  providers: [
    PaymentMethodService,
    {
      provide: IPAYMENTMETHOD_REPO,
      useClass: PaymentMethodRepositoryPrisma
    }
  ],
  exports: [PaymentMethodService]
})
export class PaymentMethodModule {}
