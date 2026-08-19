import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async generateQrDataUrl(ticketId: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { order: true },
    });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy vé');
    }
    if (ticket.order.buyerId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem vé này');
    }

    const dataUrl = await QRCode.toDataURL(ticket.qrToken);
    return { ticketId: ticket.id, qrDataUrl: dataUrl };
  }
}
