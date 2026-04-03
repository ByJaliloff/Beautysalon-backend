import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AppointmentStatus } from '../entities/appointment.entity';

export class UpdateStatusDto {
  @ApiProperty({
    enum: AppointmentStatus,
    example: AppointmentStatus.CONFIRMED,
    description: 'Yeni rezervasiya statusu (pending, confirmed, cancelled, completed)',
  })
  @IsNotEmpty({ message: 'Status boş ola bilməz' })
  @IsEnum(AppointmentStatus, {
    message: 'Status yalnız bu dəyərlərdən biri ola bilər: pending, confirmed, cancelled, completed',
  })
  status: AppointmentStatus;
}
