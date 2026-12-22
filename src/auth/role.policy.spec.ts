import type { AuthUser } from './auth-user';
import { RolePolicy } from './role.policy';

const user = (overrides: Partial<AuthUser>): AuthUser => ({
  id: 1,
  email: 'a@b.c',
  role: 'EMPLOYEE',
  employeeId: null,
  ...overrides,
});

describe('RolePolicy', () => {
  const policy = new RolePolicy();

  it('allows admin only to admins', () => {
    expect(policy.admin(user({ role: 'ADMIN' }))).toBe(true);
    expect(policy.admin(user({ role: 'EMPLOYEE' }))).toBe(false);
    expect(policy.admin(null)).toBe(false);
  });

  it('allows employee only to users linked to an employee', () => {
    expect(policy.employee(user({ employeeId: 3 }))).toBe(true);
    expect(policy.employee(user({ role: 'ADMIN' }))).toBe(false);
    expect(policy.employee(null)).toBe(false);
  });
});
