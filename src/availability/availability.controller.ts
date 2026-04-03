import { Controller, Get, Param, Query, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';

@ApiTags('Boş Saatlar (Availability)')
@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get(':workerId')
  @ApiOperation({ summary: 'İşçinin seçilmiş tarixdə boş saat aralıqlarını gətirir' })
  @ApiParam({
    name: 'workerId',
    type: Number,
    description: 'İşçinin (ustanın) ID-si',
    example: 2,
  })
  @ApiQuery({
    name: 'date',
    type: String,
    description: 'Tarix (YYYY-MM-DD formatında)',
    example: '2026-04-15',
  })
  @ApiResponse({
    status: 200,
    description: 'Boş saat aralıqlarının siyahısı (məs: ["09:00", "11:30", "14:00"])',
  })
  @ApiResponse({
    status: 400,
    description: 'Tarix formatı yanlışdır.',
  })
  async getAvailableSlots(
    @Param('workerId', ParseIntPipe) workerId: number,
    @Query('date') date: string,
  ) {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Tarix YYYY-MM-DD formatında olmalıdır (məs: 2026-04-15)');
    }

    return this.availabilityService.getAvailableSlots(workerId, date);
  }
}
