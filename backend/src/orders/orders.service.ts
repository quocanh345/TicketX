import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus, OrderStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(buyerId: string, dto: CreateOrderDto) {
    const event = await this.prisma.event.findUnique({
      where: { id: dto.eventId },
    });
    if (!event || event.status !== EventStatus.PUBLISHED) {
      throw new NotFoundException('Sự kiện không tồn tại hoặc chưa mở bán');
    }

    const ticketTypeIds = dto.items.map((item) => item.ticketTypeId);
    const ticketTypes = await this.prisma.ticketType.findMany({
      where: { id: { in: ticketTypeIds }, eventId: dto.eventId },
    });

    if (ticketTypes.length !== ticketTypeIds.length) {
      throw new BadRequestException('Có loại vé không hợp lệ cho sự kiện này');
    }

    let totalAmount = 0;
    const orderItemsData = dto.items.map((item) => {
      const ticketType = ticketTypes.find((tt) => tt.id === item.ticketTypeId)!;
      const available = ticketType.quantityTotal - ticketType.quantitySold;
      if (item.quantity > available) {
        throw new BadRequestException(
          `Loại vé "${ticketType.name}" không đủ số lượng`,
        );
      }
      const unitPrice = Number(ticketType.price);
      totalAmount += unitPrice * item.quantity;
      return {
        ticketTypeId: ticketType.id,
        unitPrice,
        quantity: item.quantity,
      };
    });

    return this.prisma.order.create({
      data: {
        buyerId,
        eventId: dto.eventId,
        totalAmount,
        currency: ticketTypes[0]?.currency ?? 'VND',
        items: { create: orderItemsData },
      },
      include: { items: true },
    });
  }

  async findOwnedByBuyerOrThrow(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, event: true, tickets: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.buyerId !== userId && order.event.organizerId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem đơn hàng này');
    }
    return order;
  }

  listMine(buyerId: string) {
    return this.prisma.order.findMany({
      where: { buyerId },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  async pay(orderId: string, buyerId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.buyerId !== buyerId) {
      throw new ForbiddenException(
        'Bạn không có quyền thanh toán đơn hàng này',
      );
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new ConflictException('Đơn hàng không ở trạng thái chờ thanh toán');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        const ticketType = await tx.ticketType.findUniqueOrThrow({
          where: { id: item.ticketTypeId },
        });

        // Atomic guard: only increments if enough stock remains at commit time,
        // so two concurrent payments can't both oversell the same ticket type.
        const updated = await tx.ticketType.updateMany({
          where: {
            id: item.ticketTypeId,
            quantitySold: { lte: ticketType.quantityTotal - item.quantity },
          },
          data: { quantitySold: { increment: item.quantity } },
        });

        if (updated.count === 0) {
          throw new ConflictException(
            'Vé đã được bán hết trong lúc bạn thanh toán',
          );
        }

        const ticketsToCreate = Array.from({ length: item.quantity }).map(
          () => ({
            orderId: order.id,
            ticketTypeId: item.ticketTypeId,
          }),
        );
        await tx.ticket.createMany({ data: ticketsToCreate });
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PAID, paidAt: new Date() },
        include: { tickets: true, items: true },
      });
    });
  }

  async cancel(orderId: string, buyerId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.buyerId !== buyerId) {
      throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new ConflictException(
        'Chỉ có thể hủy đơn hàng đang chờ thanh toán',
      );
    }
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED, cancelledAt: new Date() },
    });
  }

  async listTickets(orderId: string, userId: string) {
    const order = await this.findOwnedByBuyerOrThrow(orderId, userId);
    return this.prisma.ticket.findMany({
      where: { orderId: order.id },
      include: { ticketType: true },
    });
  }
}
