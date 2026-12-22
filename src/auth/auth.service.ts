import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './auth-user';

const authUserSelect = {
  id: true,
  email: true,
  role: true,
  employee: { select: { id: true } },
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async findById(id: number): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: authUserSelect,
    });
    return user && toAuthUser(user);
  }

  /** Returns null for an unknown email or a wrong password alike. */
  async verifyCredentials(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { ...authUserSelect, passwordHash: true },
    });
    // verify() also runs for an unknown email, so timing doesn't reveal which accounts exist.
    const valid = await this.passwordHasher.verify(
      password,
      user?.passwordHash,
    );
    if (!valid || !user) return null;
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await this.passwordHasher.hash(password) },
      });
    }
    return toAuthUser(user);
  }
}

function toAuthUser(user: {
  id: number;
  email: string;
  role: AuthUser['role'];
  employee: { id: number } | null;
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    employeeId: user.employee?.id ?? null,
  };
}
