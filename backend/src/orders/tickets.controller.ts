import { Controller, Get, Param } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get(':id/qr')
  getQr(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ticketsService.generateQrDataUrl(id, user.id);
  }
}
