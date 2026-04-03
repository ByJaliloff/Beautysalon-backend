import { IsNotEmpty, IsNumber, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty({ example: 2, description: 'İşçinin (ustanın) ID-si' })
  @IsNumber({}, { message: 'workerId rəqəm olmalıdır' })
  @IsNotEmpty({ message: 'workerId boş ola bilməz' })
  workerId: number;

  @ApiProperty({ example: 1, description: 'Xidmətin ID-si' })
  @IsNumber({}, { message: 'serviceId rəqəm olmalıdır' })
  @IsNotEmpty({ message: 'serviceId boş ola bilməz' })
  serviceId: number;

  @ApiProperty({
    example: '2026-04-15',
    description: 'Rezervasiya tarixi (YYYY-MM-DD formatında)',
  })
  @IsString({ message: 'date mətn olmalıdır' })
  @IsNotEmpty({ message: 'date boş ola bilməz' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date YYYY-MM-DD formatında olmalıdır (məs: 2026-04-15)',
  })
  date: string;

  @ApiProperty({
    example: '14:30',
    description: 'Başlanğıc saatı (HH:mm formatında)',
  })
  @IsString({ message: 'startTime mətn olmalıdır' })
  @IsNotEmpty({ message: 'startTime boş ola bilməz' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'startTime HH:mm formatında olmalıdır (məs: 14:30)',
  })
  startTime: string;
}
