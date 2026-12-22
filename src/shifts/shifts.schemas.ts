import { z } from 'zod';

const dateTime = z.iso.datetime({ offset: true });

export const shiftSchema = z
  .object({
    employeeId: z.number().int().positive(),
    startsAt: dateTime,
    endsAt: dateTime,
  })
  .refine((s) => Date.parse(s.endsAt) > Date.parse(s.startsAt), {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  });
export type ShiftInput = z.infer<typeof shiftSchema>;

export const listShiftsSchema = z.object({
  employeeId: z.coerce.number().int().positive().optional(),
  from: dateTime.optional(),
  to: dateTime.optional(),
});
export type ListShiftsQuery = z.infer<typeof listShiftsSchema>;

export const myShiftsSchema = listShiftsSchema.omit({ employeeId: true });
export type MyShiftsQuery = z.infer<typeof myShiftsSchema>;
