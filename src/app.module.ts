import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    // Must come before AuthorizationModule: its guard sets the user that authorization reads.
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        accessToken: { key: process.env.JWT_SECRET!, ttl: '1h' },
        refreshToken: false,
      }),
    }),
    AuthorizationModule.forRoot(),
    PrismaModule,
    AuthModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
