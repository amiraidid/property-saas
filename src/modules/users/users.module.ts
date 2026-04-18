import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthService } from './auth.service';
import { UsersController } from './users.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IUSER_REPOSITORY } from './users.repository';
import { UsersRepositoryPrisma } from '../../infrastructure/database/users.repository.prisma';
// import { AccessStrategy } from "../../common/strategies/access.strategy";
import { RefreshStrategy } from '../../common/strategies/refresh.strategy';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '../../common/strategies/jwt.strategy';
import { LocalStrategy } from '../../common/strategies/local.strategy';

@Module({
  imports: [PrismaModule, PassportModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    AuthService,
    RefreshStrategy,
    JwtStrategy,
    LocalStrategy,
    {
      provide: IUSER_REPOSITORY,
      useClass: UsersRepositoryPrisma,
    },
  ],
  exports: [UsersService, AuthService],
})
export class UsersModule {}
