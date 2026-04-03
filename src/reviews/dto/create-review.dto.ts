import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({
    example: 1,
    description: 'Rəy yazılacaq rezervasiyanın ID-si',
  })
  @IsNotEmpty({ message: 'appointmentId boş ola bilməz' })
  appointmentId: number;

  @ApiProperty({
    example: 5,
    description: 'Xidmətə verilən reytinq xalı (1-5 arası)',
  })
  @IsInt({ message: 'Reytinq tam ədəd olmalıdır' })
  @Min(1, { message: 'Reytinq minimum 1 ola bilər' })
  @Max(5, { message: 'Reytinq maksimum 5 ola bilər' })
  rating: number;

  @ApiPropertyOptional({
    example: 'Xidmətdən çox razı qaldım, təşəkkürlər!',
    description: 'Əlavə rəy və ya şərh (opsiyonal)',
  })
  @IsOptional()
  @IsString({ message: 'Şərh mətn olmalıdır' })
  comment?: string;
}
