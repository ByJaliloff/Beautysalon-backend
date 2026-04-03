import { Controller, Post, UseGuards, HttpException, HttpStatus, Get } from '@nestjs/common';
import { SeedService } from './seed.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Baza Doldurma (Seed)')
@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Get()
  // @Post()
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(UserRole.ADMIN)
  // @ApiBearerAuth()
  @ApiOperation({ summary: 'Test məlumatlarını avtomatik yarat' })
  @ApiResponse({ status: 201, description: 'Verilənlər bazası uğurla test məlumatları ilə dolduruldu!' })
  @ApiResponse({ status: 400, description: 'Baza artıq doludur.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Giriş qadağandır — yalnız adminlər üçün.' })
  async runSeed() {
    try {
      const message = await this.seedService.runSeed();
      if (message === 'Baza artıq doludur') {
        throw new HttpException(message, HttpStatus.BAD_REQUEST);
      }
      return { message };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('Baza doldurularkən xəta baş verdi', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
