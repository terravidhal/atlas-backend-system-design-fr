import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import type { TokenPair } from './auth.service.js';
import type { AuthenticatedUser } from './current-user.decorator.js';
import { CurrentUser } from './current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { UserPrimitives } from '../users/domain/user.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @HttpCode(201)
  register(@Body() input: RegisterDto): Promise<UserPrimitives> {
    return this.auth.register(input.email, input.password);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() input: LoginDto, @Req() request: Request): Promise<TokenPair> {
    // Express resolves the source address. The rate limiter uses it as the
    // per-address key; behind a proxy this is the proxy unless trust proxy is
    // configured deliberately. See the design note.
    return this.auth.login(input.email, input.password, request.ip);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() input: RefreshTokenDto): Promise<TokenPair> {
    return this.auth.refresh(input.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Body() input: RefreshTokenDto): Promise<void> {
    return this.auth.logout(input.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
