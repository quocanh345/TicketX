import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    role: Role;
  }) {
    return this.prisma.user.create({ data });
  }

  updateProfile(id: string, data: { fullName?: string }) {
    return this.prisma.user.update({ where: { id }, data });
  }
}
