import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../modules/users/users.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Request } from 'express';

interface Payload {
  sub: string;
  email: string;
  roleId: string | null;
  iat: number;
  exp: number;
}

@Injectable()
export class AccessStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly userService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req.cookies?.Authenticated,
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('jwt.access.secret'),
    });
  }

  // async validate(payload: Payload) {
  //     const user = await this.userService.findOne(payload.sub);
  //     if (!user) {
  //         throw new NotFoundException('user not found');
  //     }

  //     return { userId: user.id }
  // }

  async validate(payload: Payload) {
    const user = await this.userService.findOne(payload.sub);
    if (!user) {
      throw new NotFoundException('user not found');
    }

    return { ...user, userId: user.id };
  }
}
