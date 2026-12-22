import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AuthModule } from './auth/auth.module';
import { EmployeesModule } from './employees/employees.module';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter';
import { PrismaModule } from './prisma/prisma.module';
import { ShiftsModule } from './shifts/shifts.module';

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
    EmployeesModule,
    ShiftsModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
