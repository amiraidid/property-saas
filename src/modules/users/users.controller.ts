import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CreateUserDto } from './dtos/create-user.dto';
import { UsersService } from './users.service';
import { AuthService } from './auth.service';
import { SignInUserDto } from './dtos/signIn-user.dto';
import { Serialize } from '../../common/interceptors/serialize.interceptor';
import { UserDto } from './dtos/user.dto';
import type { Response } from 'express';
import { UpdateUserDto } from './dtos/update-user.dto';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { JwtRefreshAuthGuard } from '../../common/guards/jwt-refresh-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/role.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import type { User } from './users.entity';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('auth/users')
@Serialize(UserDto)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  @Post('/signup')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('USER:CREATE')
  createUser(@Body() body: CreateUserDto, @CurrentUser() user: User) {
    if (!user.id) return 'user id not found';
    return this.authService.signup(body, user);
  }

  @Post('/signin')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  async loginUser(
    @Body() body: SignInUserDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return await this.authService.signIn(body, res);
  }

  @Get('/whoami')
  @UseGuards(JwtAuthGuard)
  async whoami(@CurrentUser() user: User,) {
    return user
  }

  @Post('/signout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async signout(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!user || !user.id) {
      return { message: 'Login first' };
    }
    return await this.authService.signout(user.id, res);
  }

  @Post('refresh')
  @UseGuards(JwtRefreshAuthGuard)
  async refresh(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    if(!user.id) return 'user id not found';
    return this.authService.refreshSession(user.id, res);
  }

  @Get('/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Permissions('USER:READ')
  @Roles('SUPER_ADMIN','ADMIN')
  async findUser(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('USER:READ')
  async findAllUsers(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @CurrentUser() user: User
  ) {
    if(!user.id) return 'user id not found'
    return this.usersService.findAll(page, limit, user);
  }

  @Put('/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('USER:UPDATE')
  async updateUser(
    @Param('id') id: string, 
    @Body() body: UpdateUserDto,
    @CurrentUser() user: User
  ) {
    if(!user.id) return 'user id not found';
    return this.usersService.update(id, body, user);
  }

  @Delete('/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('USER:DELETE')
  async removeUser(@Param('id') id: string, @CurrentUser() user: User) {
    if(!user.id) return 'user id not found'
    return this.usersService.remove(id, user);
  }
}
