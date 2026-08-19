import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { TicketTypesService } from './ticket-types.service';

@Controller('events/:eventId/ticket-types')
export class TicketTypesController {
  constructor(private readonly ticketTypesService: TicketTypesService) {}

  @Public()
  @Get()
  list(@Param('eventId') eventId: string) {
    return this.ticketTypesService.listForEvent(eventId);
  }

  @Roles(Role.ORGANIZER)
  @Post()
  create(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTicketTypeDto,
  ) {
    return this.ticketTypesService.create(eventId, user.id, dto);
  }

  @Roles(Role.ORGANIZER)
  @Patch(':ticketTypeId')
  update(
    @Param('eventId') eventId: string,
    @Param('ticketTypeId') ticketTypeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateTicketTypeDto,
  ) {
    return this.ticketTypesService.update(eventId, ticketTypeId, user.id, dto);
  }

  @Roles(Role.ORGANIZER)
  @Delete(':ticketTypeId')
  remove(
    @Param('eventId') eventId: string,
    @Param('ticketTypeId') ticketTypeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketTypesService.remove(eventId, ticketTypeId, user.id);
  }
}
