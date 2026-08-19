import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { EventsService } from './events.service';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

@Injectable()
export class TicketTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  listForEvent(eventId: string) {
    return this.prisma.ticketType.findMany({ where: { eventId } });
  }

  async create(eventId: string, organizerId: string, dto: CreateTicketTypeDto) {
    await this.eventsService.findOwnedOrThrow(eventId, organizerId);
    return this.prisma.ticketType.create({
      data: {
        eventId,
        name: dto.name,
        description: dto.description,
        price: dto.price,
        currency: dto.currency ?? 'VND',
        quantityTotal: dto.quantityTotal,
        salesStart: dto.salesStart ? new Date(dto.salesStart) : undefined,
        salesEnd: dto.salesEnd ? new Date(dto.salesEnd) : undefined,
      },
    });
  }

  private async findOwnedTicketTypeOrThrow(
    eventId: string,
    ticketTypeId: string,
    organizerId: string,
  ) {
    await this.eventsService.findOwnedOrThrow(eventId, organizerId);
    const ticketType = await this.prisma.ticketType.findUnique({
      where: { id: ticketTypeId },
    });
    if (!ticketType || ticketType.eventId !== eventId) {
      throw new NotFoundException('Không tìm thấy loại vé');
    }
    return ticketType;
  }

  async update(
    eventId: string,
    ticketTypeId: string,
    organizerId: string,
    dto: UpdateTicketTypeDto,
  ) {
    await this.findOwnedTicketTypeOrThrow(eventId, ticketTypeId, organizerId);
    return this.prisma.ticketType.update({
      where: { id: ticketTypeId },
      data: {
        ...dto,
        salesStart: dto.salesStart ? new Date(dto.salesStart) : undefined,
        salesEnd: dto.salesEnd ? new Date(dto.salesEnd) : undefined,
      },
    });
  }

  async remove(eventId: string, ticketTypeId: string, organizerId: string) {
    await this.findOwnedTicketTypeOrThrow(eventId, ticketTypeId, organizerId);
    return this.prisma.ticketType.delete({ where: { id: ticketTypeId } });
  }
}
