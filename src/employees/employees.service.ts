import { Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateEmployeeInput,
  UpdateEmployeeInput,
} from './employees.schemas';

const employeeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  position: true,
  active: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, email: true, role: true } },
} as const;

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create({ account, ...data }: CreateEmployeeInput) {
    const user = account && {
      create: {
        email: account.email,
        role: account.role,
        passwordHash: await this.passwordHasher.hash(account.password),
      },
    };
    return this.prisma.employee.create({
      data: { ...data, user },
      select: employeeSelect,
    });
  }

  findAll() {
    return this.prisma.employee.findMany({
      select: employeeSelect,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      select: employeeSelect,
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  update(id: number, data: UpdateEmployeeInput) {
    return this.prisma.employee.update({
      where: { id },
      data,
      select: employeeSelect,
    });
  }

  async remove(id: number) {
    // The account goes too, otherwise it could still sign in without an employee.
    await this.prisma.$transaction(async (tx) => {
      const { userId } = await tx.employee.delete({
        where: { id },
        select: { userId: true },
      });
      if (userId) await tx.user.delete({ where: { id: userId } });
    });
  }
}
