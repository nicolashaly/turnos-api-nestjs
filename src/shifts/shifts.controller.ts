import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { RolePolicy } from '../auth/role.policy';
import { idSchema } from '../common/schemas';
import {
  type ListShiftsQuery,
  listShiftsSchema,
  type MyShiftsQuery,
  myShiftsSchema,
  type ShiftInput,
  shiftSchema,
} from './shifts.schemas';
import { ShiftsService } from './shifts.service';

@ApiTags('shifts')
@ApiBearerAuth()
@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shifts: ShiftsService) {}

  // Declared before ':id' so Express doesn't treat "me" as an id.
  @Get('me')
  @Can(RolePolicy, 'employee')
  findMine(
    @CurrentUser() user: AuthUser,
    @Query({ schema: myShiftsSchema }) query: MyShiftsQuery,
  ) {
    return this.shifts.findMany({ ...query, employeeId: user.employeeId! });
  }

  @Post()
  @Can(RolePolicy, 'admin')
  create(@Body({ schema: shiftSchema }) body: ShiftInput) {
    return this.shifts.create(body);
  }

  @Get()
  @Can(RolePolicy, 'admin')
  findMany(@Query({ schema: listShiftsSchema }) query: ListShiftsQuery) {
    return this.shifts.findMany(query);
  }

  @Get(':id')
  @Can(RolePolicy, 'admin')
  findOne(@Param('id', { schema: idSchema }) id: number) {
    return this.shifts.findOne(id);
  }

  @Put(':id')
  @Can(RolePolicy, 'admin')
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: shiftSchema }) body: ShiftInput,
  ) {
    return this.shifts.update(id, body);
  }

  @Delete(':id')
  @Can(RolePolicy, 'admin')
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number) {
    return this.shifts.remove(id);
  }
}
