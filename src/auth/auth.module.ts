import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuth } from './jwt-auth.provider';
import { RolePolicy } from './role.policy';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuth, RolePolicy],
})
export class AuthModule {}
