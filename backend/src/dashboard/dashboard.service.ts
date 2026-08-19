import { Injectable } from '@nestjs/common';
import { OrderStatus, TicketStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { EventsService } from '../events/events.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async eventSummary(eventId: string, organizerId: string) {
    await this.eventsService.findOwnedOrThrow(eventId, organizerId);

    const [soldByType, revenue, totalIssuedOrCheckedIn, totalCheckedIn] =
      await Promise.all([
        this.prisma.ticket.groupBy({
          by: ['ticketTypeId'],
          where: { ticketType: { eventId } },
          _count: { _all: true },
        }),
        this.prisma.order.aggregate({
          where: { eventId, status: OrderStatus.PAID },
          _sum: { totalAmount: true },
        }),
        this.prisma.ticket.count({
          where: {
            ticketType: { eventId },
            status: { not: TicketStatus.CANCELLED },
          },
        }),
        this.prisma.ticket.count({
          where: { ticketType: { eventId }, status: TicketStatus.CHECKED_IN },
        }),
      ]);

    const ticketTypes = await this.prisma.ticketType.findMany({
      where: { eventId },
    });
    const soldByTypeNamed = soldByType.map((row) => ({
      ticketTypeId: row.ticketTypeId,
      ticketTypeName:
        ticketTypes.find((tt) => tt.id === row.ticketTypeId)?.name ?? 'N/A',
      sold: row._count._all,
    }));

    return {
      soldByType: soldByTypeNamed,
      totalRevenue: revenue._sum.totalAmount ?? 0,
      checkInRate:
        totalIssuedOrCheckedIn === 0
          ? 0
          : totalCheckedIn / totalIssuedOrCheckedIn,
    };
  }

  async eventBuyers(eventId: string, organizerId: string, skip = 0, take = 20) {
    await this.eventsService.findOwnedOrThrow(eventId, organizerId);

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { eventId, status: OrderStatus.PAID },
        include: {
          buyer: { select: { id: true, fullName: true, email: true } },
          items: { include: { ticketType: true } },
          tickets: true,
        },
        orderBy: { paidAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.order.count({ where: { eventId, status: OrderStatus.PAID } }),
    ]);

    return { total, skip, take, orders };
  }

  async organizerOverview(organizerId: string) {
    const [eventCount, revenue, ticketsSold] = await Promise.all([
      this.prisma.event.count({ where: { organizerId } }),
      this.prisma.order.aggregate({
        where: { status: OrderStatus.PAID, event: { organizerId } },
        _sum: { totalAmount: true },
      }),
      this.prisma.ticket.count({
        where: {
          ticketType: { event: { organizerId } },
          status: { not: TicketStatus.CANCELLED },
        },
      }),
    ]);

    return {
      totalEvents: eventCount,
      totalRevenue: revenue._sum.totalAmount ?? 0,
      totalTicketsSold: ticketsSold,
    };
  }
}
