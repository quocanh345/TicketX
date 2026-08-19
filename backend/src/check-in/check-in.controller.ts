import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { CheckInService } from './check-in.service';
import { ScanDto } from './dto/scan.dto';

@Roles(Role.ORGANIZER)
@Controller()
export class CheckInController {
  constructor(private readonly checkInService: CheckInService) {}

  @HttpCode(HttpStatus.OK)
  @Post('check-in/scan')
  scan(@CurrentUser() user: AuthenticatedUser, @Body() dto: ScanDto) {
    return this.checkInService.scan(user.id, dto);
  }

  @Get('events/:id/check-ins')
  listForEvent(
    @Param('id') eventId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.checkInService.listForEvent(eventId, user.id);
  }
}
