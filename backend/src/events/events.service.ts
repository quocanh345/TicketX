import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizerId: string, dto: CreateEventDto) {
    return this.prisma.event.create({
      data: {
        organizerId,
        title: dto.title,
        description: dto.description,
        venueName: dto.venueName,
        address: dto.address,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
        coverImageUrl: dto.coverImageUrl,
      },
    });
  }

  listPublished() {
    return this.prisma.event.findMany({
      where: { status: EventStatus.PUBLISHED },
      orderBy: { startAt: 'asc' },
      include: { ticketTypes: true },
    });
  }

  listMine(organizerId: string) {
    return this.prisma.event.findMany({
      where: { organizerId },
      orderBy: { createdAt: 'desc' },
      include: { ticketTypes: true },
    });
  }

  async findByIdOrThrow(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { ticketTypes: true },
    });
    if (!event) {
      throw new NotFoundException('Không tìm thấy sự kiện');
    }
    return event;
  }

  async findOwnedOrThrow(id: string, organizerId: string) {
    const event = await this.findByIdOrThrow(id);
    if (event.organizerId !== organizerId) {
      throw new ForbiddenException('Bạn không phải người tổ chức sự kiện này');
    }
    return event;
  }

  async update(id: string, organizerId: string, dto: UpdateEventDto) {
    await this.findOwnedOrThrow(id, organizerId);
    return this.prisma.event.update({
      where: { id },
      data: {
        ...dto,
        startAt: dto.startAt ? new Date(dto.startAt) : undefined,
        endAt: dto.endAt ? new Date(dto.endAt) : undefined,
      },
    });
  }

  async cancel(id: string, organizerId: string) {
    await this.findOwnedOrThrow(id, organizerId);
    return this.prisma.event.update({
      where: { id },
      data: { status: EventStatus.CANCELLED },
    });
  }
}
