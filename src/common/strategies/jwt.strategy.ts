import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../modules/users/users.service';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly userService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => request.cookies?.Authenticated,
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow('jwt.access.secret'),
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.userService.findOne(payload.sub);
    if (!user) {
      throw new NotFoundException('user not found');
    }

    return { ...user, userId: user.id };
  }
}
