import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dtos/create-user.dto';
import { SignInUserDto } from './dtos/signIn-user.dto';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { User } from './users.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  async signup(dto: CreateUserDto, current: User) {
    return this.usersService.create({
      ...dto,
      password: await bcrypt.hash(dto.password, 10),
    }, current);
  }

  async signIn(dto: SignInUserDto, res: Response) {
    const user = await this.verifyUser(dto.email, dto.password);
    await this.issueSession(user, res);
    return user;
  }

  async signout(userId: string, res: Response) {
    await this.usersService.removeRefreshTokes(userId);

    const isProd = this.config.get('NODE_ENV') === 'production';

    res.clearCookie('Authenticated', {
      httpOnly: true,
      secure: isProd,
      sameSite: 'strict',
    });
    res.clearCookie('refresh', {
      httpOnly: true,
      secure: isProd,
    });
    return 'Successfully logout';
  }

  async refreshSession(userId: string, res: Response) {
    const user = await this.usersService.findOne(userId);
    await this.issueSession(user, res);
    return user;
  }

  async validateRefreshToken(userId: string, token?: string) {
    if (!token) throw new UnauthorizedException('Invalid refresh token');

    const user = await this.usersService.findOne(userId);
    if (!user?.refreshToken)
      throw new UnauthorizedException('Invalid refresh token');

    const isValid = await bcrypt.compare(token, user.refreshToken);
    if (!isValid) throw new UnauthorizedException('Invalid refresh token');

    return user;
  }

  async verifyUser(email: string, password: string) {
    const user = await this.usersService.findbyEmail(email);
    const valid = user && (await bcrypt.compare(password, user.password));

    if (!valid) {
      throw new UnauthorizedException('Invalid credentials')
    }
    return user;
  }

  private async issueSession(user: any, res: Response) {
    const tokens = await this.generateTokens(user.id, user.email, user.roleId);

    await this.usersService.refresh(
      user.id,
      await bcrypt.hash(tokens.refreshToken, 10),
    );

    this.setCookies(res, tokens);
  }

  private setCookies(res: Response, { accessToken, refreshToken }) {
    const isProd = this.config.get('NODE_ENV') === 'production';

    res.cookie('Authenticated', accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'strict',
      expires: this.expiry('jwt.access.expiresIn'),
    });

    res.cookie('refresh', refreshToken, {
      httpOnly: true,
      secure: isProd,
      expires: this.expiry('jwt.refresh.expiresIn'),
    });
  }

  private expiry(path: string) {
    return new Date(Date.now() + this.toMs(this.config.getOrThrow(path)));
  }

  private toMs(value: string): number {
    if (/^\d+$/.test(value)) return Number(value);

    const [, num, unit] = value.match(/^(\d+)(ms|s|m|h|d)$/i) || [];
    const map = { ms: 1, s: 1e3, m: 6e4, h: 3.6e6, d: 8.64e7 };

    if (!num || !unit) throw new Error(`Invalid duration: ${value}`);
    return Number(num) * map[unit.toLowerCase()];
  }

  private async generateTokens(userId: string, email: string, roleId: string) {
    const payload = { sub: userId, email, roleId };

    const sign = (secret: string, expiresIn: string) =>
      this.jwt.signAsync(payload, {
        secret,
        expiresIn: Math.floor(this.toMs(expiresIn) / 1000),
      });

    return {
      accessToken: await sign(
        this.config.getOrThrow('jwt.access.secret'),
        this.config.getOrThrow('jwt.access.expiresIn'),
      ),
      refreshToken: await sign(
        this.config.getOrThrow('jwt.refresh.secret'),
        this.config.getOrThrow('jwt.refresh.expiresIn'),
      ),
    };
  }
}
