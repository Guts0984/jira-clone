import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetMe, LogIn, LogOut, Refresh, Register } from '@app/backend-core';
import type { Request, Response } from 'express';
import { ENV } from '../../../constants.js';
import type { Env } from '../../../config/env.js';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import { Public } from './auth.guard.js';
import { CurrentUserDto, LoginDto, RegisterDto } from './dto/auth.dto.js';
import { clearSessionCookies, REFRESH_COOKIE, setSessionCookies } from './session-cookies.js';

function refreshCookie(request: Request): string | undefined {
  return (request.cookies as Record<string, string | undefined>)[REFRESH_COOKIE];
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly register: Register,
    private readonly logIn: LogIn,
    private readonly refresh: Refresh,
    private readonly logOut: LogOut,
    private readonly getMe: GetMe,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Public()
  @Post('register')
  @ApiCreatedResponse({ type: CurrentUserDto, description: 'Registered and logged in (#59).' })
  async registerUser(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CurrentUserDto> {
    const { user, session } = await this.register.execute(body);
    setSessionCookies(response, this.env, session);
    return user;
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: CurrentUserDto })
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CurrentUserDto> {
    const { user, session } = await this.logIn.execute(body);
    setSessionCookies(response, this.env, session);
    return user;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'New cookies; the old Session has ended (#47).' })
  async refreshSession(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    try {
      setSessionCookies(response, this.env, await this.refresh.execute(refreshCookie(request)));
    } catch (error) {
      clearSessionCookies(response, this.env);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description: 'Session ended and cookies cleared, also without a session.',
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logOut.execute(refreshCookie(request));
    clearSessionCookies(response, this.env);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOkResponse({ type: CurrentUserDto })
  me(@Req() request: AuthenticatedRequest): Promise<CurrentUserDto> {
    return this.getMe.execute(request.auth.userId);
  }
}
