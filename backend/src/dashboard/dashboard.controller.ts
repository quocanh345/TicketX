import { Controller, Get, Param, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { DashboardService } from './dashboard.service';

@Roles(Role.ORGANIZER)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('organizer/overview')
  organizerOverview(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.organizerOverview(user.id);
  }

  @Get('events/:id/summary')
  eventSummary(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.dashboardService.eventSummary(id, user.id);
  }

  @Get('events/:id/buyers')
  eventBuyers(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.dashboardService.eventBuyers(
      id,
      user.id,
      skip ? Number(skip) : undefined,
      take ? Number(take) : undefined,
    );
  }
}
