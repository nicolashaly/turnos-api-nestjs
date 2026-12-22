import type { Role } from '@prisma/client';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  employeeId: number | null;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
