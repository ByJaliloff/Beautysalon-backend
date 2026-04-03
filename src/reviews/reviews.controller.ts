import { Controller, Post, Body, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ReqUser } from '../auth/decorators/req-user.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Rəylər (Reviews)')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // ═══════════════════════════════════════════
  // Yeni rəy yaratmaq (yalnız müştərilər)
  // ═══════════════════════════════════════════
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tamamlanmış xidmətə (rezervasiyaya) rəy yazmaq' })
  @ApiResponse({ status: 201, description: 'Rəy uğurla əlavə edildi.' })
  @ApiResponse({ status: 400, description: 'Yalnız tamamlanmış xidmətlərə rəy yaza bilərsiniz.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Bu rezervasiya sizə aid deyil / Sizin icazəniz yoxdur.' })
  @ApiResponse({ status: 404, description: 'Rezervasiya tapılmadı.' })
  @ApiResponse({ status: 409, description: 'Bu xidmət üçün artıq rəy yazmısınız.' })
  async createReview(
    @ReqUser() user: { id: number; role: string },
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(user.id, dto);
  }

  // ═══════════════════════════════════════════
  // İşçinin rəylərini gətirmək (Hər kəsə açıq)
  // ═══════════════════════════════════════════
  @Get('worker/:workerId')
  @ApiOperation({ summary: 'Seçilmiş ustanın bütün rəylərini gətirmək (Hər kəsə açıq)' })
  @ApiParam({ name: 'workerId', type: Number, description: 'İşçinin (ustanın) ID-si' })
  @ApiResponse({ status: 200, description: 'Ustanın rəyləri və ümumi reytinqi uğurla gətirildi.' })
  async getWorkerReviews(@Param('workerId', ParseIntPipe) workerId: number) {
    return this.reviewsService.getWorkerReviews(workerId);
  }
}
