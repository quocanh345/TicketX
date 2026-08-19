import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { EventsService } from '../events/events.service';
import { ScanDto } from './dto/scan.dto';

@Injectable()
export class CheckInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async scan(organizerId: string, dto: ScanDto) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { qrToken: dto.qrToken },
      include: {
        ticketType: { include: { event: true } },
        checkIn: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException('Mã QR không hợp lệ');
    }

    if (ticket.ticketType.event.organizerId !== organizerId) {
      throw new ForbiddenException('Vé này không thuộc sự kiện bạn tổ chức');
    }

    if (ticket.status === TicketStatus.CANCELLED) {
      throw new ConflictException('Vé đã bị hủy');
    }

    if (ticket.status === TicketStatus.CHECKED_IN) {
      throw new ConflictException({
        message: 'Vé đã được check-in trước đó',
        checkedInAt: ticket.checkIn?.checkedInAt,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: { id: ticket.id, status: TicketStatus.ISSUED },
        data: { status: TicketStatus.CHECKED_IN },
      });

      if (updated.count === 0) {
        throw new ConflictException('Vé đã được check-in trước đó');
      }

      const checkIn = await tx.checkIn.create({
        data: {
          ticketId: ticket.id,
          checkedInById: organizerId,
          gate: dto.gate,
        },
      });

      return {
        ticketId: ticket.id,
        ticketType: ticket.ticketType.name,
        eventTitle: ticket.ticketType.event.title,
        checkedInAt: checkIn.checkedInAt,
      };
    });
  }

  listForEvent(eventId: string, organizerId: string) {
    return this.eventsService.findOwnedOrThrow(eventId, organizerId).then(() =>
      this.prisma.checkIn.findMany({
        where: { ticket: { ticketType: { eventId } } },
        include: {
          ticket: { include: { ticketType: true } },
          checkedInBy: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { checkedInAt: 'desc' },
      }),
    );
  }
}
