import { Inject, Injectable } from '@nestjs/common';
import { CreateLandlordDto } from './dto/create-landlord.dto';
import { UpdateLandlordDto } from './dto/update-landlord.dto';
import { ILANDLORD_REPO } from './landlords.repository';
import type { ILandlordRepository } from './landlords.repository';
import { Landlord } from './landlords.entity';
import type { IUserRepository } from '../users/users.repository';
import { User } from '../users/users.entity';

@Injectable()
export class LandlordsService {
  constructor(
    @Inject(ILANDLORD_REPO)
    private readonly landlordRepo: ILandlordRepository,
  ) { }

  create(dto: CreateLandlordDto, user: User) {
    const data: Landlord = {
      firstName: dto.firstName,
      middleName: dto.middleName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      address: dto.address,
      city: dto.city,
      companyId: user.companyId,
      profit: 0,
      nationality: dto.nationality,
      nationalID: dto.nationalID
    }

    return this.landlordRepo.create(data, user)
  }

  createBulk(dtos: CreateLandlordDto[], user: User) {
    const data: Landlord[] = dtos.map(dto => {
      return {
        firstName: dto.firstName,
        middleName: dto.middleName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        companyId: user.companyId,
        profit: 0,
        nationality: dto.nationality,
        nationalID: dto.nationalID
      }
    });

    return this.landlordRepo.createBulk(data, user)
  }

  findAll(page: string, limit: string, user: User) {
    return this.landlordRepo.findAll(page, limit, user)
  }

  findOne(id: string, user: User) {
    return this.landlordRepo.findOne(id, user)
  }

  async update(id: string, dto: UpdateLandlordDto, user: User) {
    const landlord = await this.findOne(id, user);

    const data: Landlord = {
      firstName: dto.firstName || landlord.firstName,
      middleName: dto.middleName || landlord.middleName,
      lastName: dto.lastName || landlord.lastName,
      email: dto.email || landlord.email,
      phone: dto.phone || landlord.phone,
      address: dto.address || landlord.address,
      city: dto.city || landlord.city,
      nationality: dto.nationality || landlord.nationality,
      nationalID: dto.nationalID || landlord.nationalID,
      companyId: landlord.companyId,
      profit: landlord.profit
    }

    return this.landlordRepo.update(id, data, user);
  }

  remove(id: string, user: User) {
    return this.landlordRepo.remove(id, user);
  }
}
