import { Policy } from '@nestjs/authorization';
import type { AuthUser } from './auth-user';

@Policy()
export class RolePolicy {
  admin(user: AuthUser | null) {
    return user?.role === 'ADMIN';
  }

  employee(user: AuthUser | null) {
    return user?.employeeId != null;
  }
}
