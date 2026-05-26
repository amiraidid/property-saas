import { Inject, Injectable } from '@nestjs/common';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import type { IAccountsRepository } from './accounts.repository';
import { IACCOUNTS_REPO } from './accounts.repository';
import { User } from '../users/users.entity';
import { Account } from './accounts.entity';
import { AccountType } from './accounts.enum';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class AccountsService {

  constructor(
    @Inject(IACCOUNTS_REPO) 
    private readonly accountRepo: IAccountsRepository
  ) {}

  create(dto: CreateAccountDto, current: User) {
    const data: Account = {
      name: dto.name,
      code: dto.code,
      type: dto.type as AccountType,
      companyId: current.companyId,
    }

    return this.accountRepo.create(data, current);
  }

  createBulk(dtos: CreateAccountDto[], current: User) {
    const data: Account[] = dtos.map(dto => ({
      name: dto.name,
      code: dto.code,
      type: dto.type as AccountType,
      companyId: current.companyId,
    }));

    return this.accountRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.accountRepo.findAll(page, limit, current)
  }

  findOne(id: string, current: User) {
    return this.accountRepo.findOne(id, current);
  }

  async update(id: string, dto: UpdateAccountDto, current: User) {
    const account = await this.findOne(id, current);
    if(!account || !account.id) throw new NotFoundError('account not found');

    const data: Account = {
      name: dto.name || account.name,
      code: dto.code || account.code,
      type: dto.type || account.type,
      companyId: current.companyId,
    }

    return this.accountRepo.update(account.id, data, current);
  }

  async remove(id: string, current: User) {
    const account = await this.findOne(id, current);
    if(!account || !account.id) throw new NotFoundError('account not found');

    return this.accountRepo.remove(account.id, current)
  }
}
