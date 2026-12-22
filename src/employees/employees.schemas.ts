import { z } from 'zod';

const name = z.string().trim().min(1).max(100);

export const createEmployeeSchema = z.object({
  firstName: name,
  lastName: name,
  position: name,
  account: z
    .object({
      email: z.email(),
      password: z.string().min(8).max(128),
      role: z.enum(['ADMIN', 'EMPLOYEE']).default('EMPLOYEE'),
    })
    .optional(),
});
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z
  .object({
    firstName: name,
    lastName: name,
    position: name,
    active: z.boolean(),
  })
  .partial();
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
