import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AuthUser } from './auth-user';
import { AuthService } from './auth.service';

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  // The user is reloaded on every request, so role changes and deletions apply immediately.
  validate({ sub }: JwtClaims) {
    const id = Number(sub);
    return Number.isInteger(id) ? this.auth.findById(id) : null;
  }
}
