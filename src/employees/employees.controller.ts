import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../auth/role.policy';
import { idSchema } from '../common/schemas';
import {
  type CreateEmployeeInput,
  createEmployeeSchema,
  type UpdateEmployeeInput,
  updateEmployeeSchema,
} from './employees.schemas';
import { EmployeesService } from './employees.service';

@ApiTags('employees')
@ApiBearerAuth()
@Can(RolePolicy, 'admin')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Post()
  create(@Body({ schema: createEmployeeSchema }) body: CreateEmployeeInput) {
    return this.employees.create(body);
  }

  @Get()
  findAll() {
    return this.employees.findAll();
  }

  @Get(':id')
  findOne(@Param('id', { schema: idSchema }) id: number) {
    return this.employees.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateEmployeeSchema }) body: UpdateEmployeeInput,
  ) {
    return this.employees.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number) {
    return this.employees.remove(id);
  }
}
