import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ListShiftsQuery, ShiftInput } from './shifts.schemas';

const shiftSelect = {
  id: true,
  employeeId: true,
  startsAt: true,
  endsAt: true,
  createdAt: true,
} as const;

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: ShiftInput) {
    await this.assertAssignable(input.employeeId);
    return this.saveOrConflict(() =>
      this.prisma.shift.create({ data: toData(input), select: shiftSelect }),
    );
  }

  async update(id: number, input: ShiftInput) {
    await this.assertAssignable(input.employeeId);
    return this.saveOrConflict(() =>
      this.prisma.shift.update({
        where: { id },
        data: toData(input),
        select: shiftSelect,
      }),
    );
  }

  async remove(id: number) {
    await this.prisma.shift.delete({ where: { id } });
  }

  async findOne(id: number) {
    const shift = await this.prisma.shift.findUnique({
      where: { id },
      select: shiftSelect,
    });
    if (!shift) throw new NotFoundException('Shift not found');
    return shift;
  }

  /** Shifts that overlap [from, to), oldest first. */
  findMany({ employeeId, from, to }: ListShiftsQuery) {
    return this.prisma.shift.findMany({
      where: {
        employeeId,
        startsAt: to ? { lt: new Date(to) } : undefined,
        endsAt: from ? { gt: new Date(from) } : undefined,
      },
      select: shiftSelect,
      orderBy: { startsAt: 'asc' },
    });
  }

  private async assertAssignable(employeeId: number) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
      select: { active: true },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    if (!employee.active) throw new ConflictException('Employee is inactive');
  }

  // Overlaps are rejected by the Shift_no_overlap exclusion constraint, so
  // concurrent requests can't both book the same slot.
  private async saveOrConflict<T>(save: () => Promise<T>) {
    try {
      return await save();
    } catch (error) {
      if (isOverlapError(error)) {
        throw new ConflictException(
          'Shift overlaps another shift of this employee',
        );
      }
      throw error;
    }
  }
}

function toData(input: ShiftInput) {
  return {
    employeeId: input.employeeId,
    startsAt: new Date(input.startsAt),
    endsAt: new Date(input.endsAt),
  };
}

export function isOverlapError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientUnknownRequestError &&
    error.message.includes('Shift_no_overlap')
  );
}
