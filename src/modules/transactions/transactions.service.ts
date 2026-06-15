import { Inject, Injectable } from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TRANSACTION_REPO } from './transaction.repository';
import type { ITransactionRepository } from './transaction.repository';
import { User } from '../users/users.entity';
import { Transaction } from './transaction.entity';
import { ForbiddenError } from '../../common/errors/ForbiddenError';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class TransactionsService {
  constructor(
    @Inject(TRANSACTION_REPO) 
    private readonly transactionRepo: ITransactionRepository
  ) {}

  create(dto: CreateTransactionDto, current: User) {
    const ref = `ref-${Math.floor(Math.random() * 99999)}`;
    const data: Transaction = {
      companyId: current.companyId,
      date: new Date(dto.date),
      entries: dto.entries,
      description: dto.description,
      reference: ref
    }
    return this.transactionRepo.createTransaction(data, current);
  }

  findAll(page: number, limit: number, current: User) {
    return this.transactionRepo.fetchTransactions(page, limit, current);
  }

  findOne(id: string, current: User) {
    return this.transactionRepo.findTransaction(id, current);
  }

  async update(id: string, dto: UpdateTransactionDto, current: User) {
    const transaction = await this.findOne(id, current);
    if (!transaction || !transaction.id) {
      throw new NotFoundError('not found transaction');
    }

    if (transaction.companyId !== current.companyId) {
      throw new ForbiddenError('Forbidden Resource')
    }

    const data: Transaction = {
      companyId: transaction.companyId,
      date: dto.date ? new Date(dto.date) : transaction.date,
      entries: dto.entries || transaction.entries,
      description: dto.description || transaction.description,
      reference: transaction.reference
    }

    return this.transactionRepo.updateTransaction(transaction.id, data, current)
  }

  async remove(id: string, current: User) {
    const transaction = await this.findOne(id, current);
    if (!transaction || !transaction.id) {
      throw new NotFoundError('not found transaction');
    }

    if (transaction.companyId !== current.companyId) {
      throw new ForbiddenError('Forbidden Resource')
    }

    return this.transactionRepo.removeTransaction(transaction.id, current)

  }
}
