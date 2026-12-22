import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const statusByCode: Record<string, () => HttpException> = {
  P2002: () => new ConflictException('A record with that value already exists'),
  P2025: () => new NotFoundException('Record not found'),
};

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const mapped = statusByCode[exception.code];
    super.catch(mapped ? mapped() : exception, host);
  }
}
