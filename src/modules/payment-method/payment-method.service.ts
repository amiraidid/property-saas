import { Inject, Injectable } from '@nestjs/common';
import { CreatePaymentMethodDto } from './dto/create-paymant-method.dto';
import { UpdatePaymentMethodDto } from './dto/update-paymant-method.dto';
import type { IPaymentMethodRepository } from './payment-method.repository';
import { IPAYMENTMETHOD_REPO } from './payment-method.repository';
import { User } from '../users/users.entity';
import { PaymentMethod } from './payment-method.entity';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class PaymentMethodService {
  constructor(@Inject(IPAYMENTMETHOD_REPO) private readonly paymentMethodRepo: IPaymentMethodRepository) { }

  create(dto: CreatePaymentMethodDto, current: User) {
    const data: PaymentMethod = {
      name: dto.name,
      accountNumber: dto.accountNumber,
      accountId: dto.accountId,
      description: dto.description,
      companyId: current.companyId,
      isActive: true,
    }

    return this.paymentMethodRepo.create(data, current);
  }

  createBulk(dtos: CreatePaymentMethodDto[], current: User) {
    const data: PaymentMethod[] = dtos.map(dto => ({
      name: dto.name,
      accountNumber: dto.accountNumber,
      accountId: dto.accountId,
      description: dto.description,
      companyId: current.companyId,
      isActive: true,
    }))

    return this.paymentMethodRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.paymentMethodRepo.findAll(page, limit, current);
  }

  findOne(id: string, current: User) {
    return this.paymentMethodRepo.findOne(id, current);
  }

  async update(id: string, dto: UpdatePaymentMethodDto, current: User) {
    const paymentMethod = await this.findOne(id, current);
    if (!paymentMethod || !paymentMethod.id) throw new NotFoundError('payment method not found');

    const data: PaymentMethod = {
      name: dto.name || paymentMethod.name,
      accountNumber: dto.accountNumber || paymentMethod.accountNumber,
      description: dto.description || paymentMethod.description,
      accountId: dto.accountId || paymentMethod.accountId,
      companyId: paymentMethod.companyId,
      isActive: dto.isActive
    }

    return this.paymentMethodRepo.update(paymentMethod.id, data, current);
  }

  async remove(id: string, current: User) {
    const paymentMethod = await this.findOne(id, current);
    if (!paymentMethod || !paymentMethod.id) throw new NotFoundError('payment method not found');

    return this.paymentMethodRepo.remove(paymentMethod.id, current)
  }
}
