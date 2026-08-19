import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

@Module({
  controllers: [OrdersController, TicketsController],
  providers: [OrdersService, TicketsService],
  exports: [OrdersService],
})
export class OrdersModule {}
