import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @IsIn(['BUYER', 'ORGANIZER'], {
    message: 'role phải là BUYER hoặc ORGANIZER',
  })
  role?: Extract<Role, 'BUYER' | 'ORGANIZER'>;
}
