import { Controller, Post, Body, Get, Patch, Param, ParseIntPipe, UseGuards, Request } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ReqUser } from '../auth/decorators/req-user.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Rezervasiyalar')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  // ═══════════════════════════════════════════
  // Yeni rezervasiya yarat (yalnız müştərilər)
  // ═══════════════════════════════════════════
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Yeni rezervasiya yaratmaq (yalnız müştərilər üçün)' })
  @ApiResponse({ status: 201, description: 'Rezervasiya uğurla yaradıldı.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 404, description: 'İşçi və ya xidmət tapılmadı.' })
  @ApiResponse({ status: 409, description: 'Bu usta seçilmiş saat aralığında məşğuldur.' })
  async createAppointment(
    @ReqUser() user: { id: number; role: string },
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.appointmentsService.create(user.id, dto);
  }

  // ═══════════════════════════════════════════
  // Rezervasiya statusunu yenilə
  // ═══════════════════════════════════════════
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.WORKER, UserRole.CUSTOMER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rezervasiya statusunu yenilə' })
  @ApiParam({ name: 'id', type: Number, description: 'Rezervasiyanın ID-si' })
  @ApiBody({ type: UpdateStatusDto })
  @ApiResponse({ status: 200, description: 'Status uğurla yeniləndi.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Bu əməliyyat üçün icazəniz yoxdur.' })
  @ApiResponse({ status: 404, description: 'Rezervasiya tapılmadı.' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @ReqUser() user: { id: number; role: string },
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.updateStatus(id, user, dto);
  }

  // ═══════════════════════════════════════════
  // Bütün rezervasiyalar (ümumi)
  // ═══════════════════════════════════════════
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@Request() req) {
    // req.user parametrini servisə göndəririk ki, kimin daxil olduğunu bilsin
    return this.appointmentsService.findAll(req.user);
  }

  // ═══════════════════════════════════════════
  // Müştəri Paneli
  // ═══════════════════════════════════════════
  @Get('my-appointments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Müştərinin öz gələcək rezervasiyalarının siyahısı' })
  @ApiResponse({ status: 200, description: 'Müştərinin aktiv rezervasiyaları uğurla gətirildi.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Giriş qadağandır — yalnız müştərilər üçün.' })
  async getMyAppointments(@ReqUser() user: { id: number; role: string }) {
    return this.appointmentsService.findAllForCustomer(user.id);
  }

  // ═══════════════════════════════════════════
  // İşçi Paneli
  // ═══════════════════════════════════════════
  @Get('daily-work')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.WORKER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'İşçinin bugünkü iş qrafiki (təsdiqlənmiş işlər)' })
  @ApiResponse({ status: 200, description: 'Bugünkü iş qrafiki uğurla gətirildi.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Giriş qadağandır — yalnız işçilər üçün.' })
  async getDailyWork(@ReqUser() user: { id: number; role: string }) {
    return this.appointmentsService.findAllDailyForWorker(user.id);
  }

  // ═══════════════════════════════════════════
  // Admin Paneli üçün Dashboard Statistika
  // ═══════════════════════════════════════════
  @Get('admin-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin paneli üçün ümumi statistika' })
  @ApiResponse({ status: 200, description: 'Ümumi statistika uğurla gətirildi.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Giriş qadağandır — yalnız adminlər üçün.' })
  async getAdminStats() {
    return this.appointmentsService.getAdminStats();
  }

  // ═══════════════════════════════════════════
  // Usta Paneli üçün Dashboard Statistika
  // ═══════════════════════════════════════════
  @Get('worker-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.WORKER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Usta (Worker) paneli üçün şəxsi statistika' })
  @ApiResponse({ status: 200, description: 'Şəxsi statistika uğurla gətirildi.' })
  @ApiResponse({ status: 401, description: 'İcazə yoxdur / Token etibarsızdır.' })
  @ApiResponse({ status: 403, description: 'Giriş qadağandır — yalnız işçilər üçün.' })
  async getWorkerStats(@ReqUser() user: { id: number; role: string }) {
    return this.appointmentsService.getWorkerStats(user.id);
  }
}

