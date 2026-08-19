import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.id, dto);
  }

  @Get('mine')
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listMine(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findOwnedByBuyerOrThrow(id, user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/pay')
  pay(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.pay(id, user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.cancel(id, user.id);
  }

  @Get(':id/tickets')
  listTickets(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listTickets(id, user.id);
  }
}
