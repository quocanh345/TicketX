import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { TicketTypesController } from './ticket-types.controller';
import { TicketTypesService } from './ticket-types.service';

@Module({
  controllers: [EventsController, TicketTypesController],
  providers: [EventsService, TicketTypesService],
  exports: [EventsService],
})
export class EventsModule {}
