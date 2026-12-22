import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ShiftsService } from './shifts.service';

const input = {
  employeeId: 1,
  startsAt: '2027-01-01T08:00:00Z',
  endsAt: '2027-01-01T12:00:00Z',
};

const overlapError = new Prisma.PrismaClientUnknownRequestError(
  'conflicting key value violates exclusion constraint "Shift_no_overlap"',
  { clientVersion: 'test' },
);

describe('ShiftsService', () => {
  let prisma: {
    employee: { findUnique: jest.Mock };
    shift: { create: jest.Mock };
  };
  let service: ShiftsService;

  beforeEach(() => {
    prisma = {
      employee: { findUnique: jest.fn().mockResolvedValue({ active: true }) },
      shift: { create: jest.fn().mockResolvedValue({ id: 1 }) },
    };
    service = new ShiftsService(prisma as unknown as PrismaService);
  });

  it('stores the dates as Date objects', async () => {
    await service.create(input);
    expect(prisma.shift.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          employeeId: 1,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
        },
      }),
    );
  });

  it('turns an overlap violation into a 409', async () => {
    prisma.shift.create.mockRejectedValue(overlapError);
    await expect(service.create(input)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rethrows other database errors', async () => {
    const other = new Error('connection lost');
    prisma.shift.create.mockRejectedValue(other);
    await expect(service.create(input)).rejects.toBe(other);
  });

  it('rejects an unknown employee', async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    await expect(service.create(input)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.shift.create).not.toHaveBeenCalled();
  });

  it('rejects an inactive employee', async () => {
    prisma.employee.findUnique.mockResolvedValue({ active: false });
    await expect(service.create(input)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.shift.create).not.toHaveBeenCalled();
  });
});
