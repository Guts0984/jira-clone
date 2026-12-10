import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  Argon2PasswordHasher,
  CLOCK,
  type Clock,
  GetMe,
  JoseTokenIssuer,
  LOGIN_THROTTLE,
  type LoginThrottle,
  LogIn,
  LogOut,
  PASSWORD_HASHER,
  type PasswordHasher,
  Refresh,
  REFRESH_SESSION_REPOSITORY,
  type RefreshSessionRepository,
  Register,
  SessionStarter,
  SystemClock,
  TOKEN_ISSUER,
  type TokenIssuer,
  TypeOrmLoginThrottle,
  TypeOrmRefreshSessionRepository,
  TypeOrmUnitOfWork,
  TypeOrmUserRepository,
  UNIT_OF_WORK,
  USER_REPOSITORY,
  type UserRepository,
} from '@app/backend-core';
import type { DataSource } from 'typeorm';
import { DATA_SOURCE, ENV } from '../constants.js';
import type { Env } from '../config/env.js';
import { AuthController } from './presentation/http/auth.controller.js';
import { AuthGuard } from './presentation/http/auth.guard.js';

/** Composition root of the Identity context: ports → adapters, use cases built by factories. */
@Module({
  controllers: [AuthController],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    {
      provide: TOKEN_ISSUER,
      inject: [ENV],
      useFactory: (env: Env) => new JoseTokenIssuer(env.JWT_SECRET, env.ACCESS_TOKEN_TTL_SECONDS),
    },
    {
      provide: USER_REPOSITORY,
      inject: [UNIT_OF_WORK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork) => new TypeOrmUserRepository(unitOfWork),
    },
    {
      provide: REFRESH_SESSION_REPOSITORY,
      inject: [UNIT_OF_WORK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork) =>
        new TypeOrmRefreshSessionRepository(unitOfWork),
    },
    {
      provide: LOGIN_THROTTLE,
      inject: [DATA_SOURCE, UNIT_OF_WORK],
      useFactory: (dataSource: DataSource, unitOfWork: TypeOrmUnitOfWork) =>
        new TypeOrmLoginThrottle(dataSource, unitOfWork),
    },
    {
      provide: SessionStarter,
      inject: [REFRESH_SESSION_REPOSITORY, TOKEN_ISSUER, CLOCK, ENV],
      useFactory: (
        sessions: RefreshSessionRepository,
        tokens: TokenIssuer,
        clock: Clock,
        env: Env,
      ) => new SessionStarter(sessions, tokens, clock, env.REFRESH_TOKEN_TTL_SECONDS * 1000),
    },
    {
      provide: Register,
      inject: [UNIT_OF_WORK, USER_REPOSITORY, PASSWORD_HASHER, SessionStarter],
      useFactory: (
        unitOfWork: TypeOrmUnitOfWork,
        users: UserRepository,
        hasher: PasswordHasher,
        starter: SessionStarter,
      ) => new Register(unitOfWork, users, hasher, starter),
    },
    {
      provide: LogIn,
      inject: [
        UNIT_OF_WORK,
        USER_REPOSITORY,
        PASSWORD_HASHER,
        LOGIN_THROTTLE,
        SessionStarter,
        CLOCK,
      ],
      useFactory: (
        unitOfWork: TypeOrmUnitOfWork,
        users: UserRepository,
        hasher: PasswordHasher,
        throttle: LoginThrottle,
        starter: SessionStarter,
        clock: Clock,
      ) => new LogIn(unitOfWork, users, hasher, throttle, starter, clock),
    },
    {
      provide: Refresh,
      inject: [UNIT_OF_WORK, REFRESH_SESSION_REPOSITORY, TOKEN_ISSUER, SessionStarter, CLOCK],
      useFactory: (
        unitOfWork: TypeOrmUnitOfWork,
        sessions: RefreshSessionRepository,
        tokens: TokenIssuer,
        starter: SessionStarter,
        clock: Clock,
      ) => new Refresh(unitOfWork, sessions, tokens, starter, clock),
    },
    {
      provide: LogOut,
      inject: [UNIT_OF_WORK, REFRESH_SESSION_REPOSITORY, TOKEN_ISSUER, CLOCK],
      useFactory: (
        unitOfWork: TypeOrmUnitOfWork,
        sessions: RefreshSessionRepository,
        tokens: TokenIssuer,
        clock: Clock,
      ) => new LogOut(unitOfWork, sessions, tokens, clock),
    },
    {
      provide: GetMe,
      inject: [UNIT_OF_WORK, USER_REPOSITORY],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, users: UserRepository) =>
        new GetMe(unitOfWork, users),
    },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class IdentityModule {}
