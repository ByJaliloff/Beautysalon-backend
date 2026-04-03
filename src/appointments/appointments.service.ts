import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { Service } from '../services/entities/service.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';


@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
  ) {}

  // ═══════════════════════════════════════════════════
  // Yeni rezervasiya yarat
  // ═══════════════════════════════════════════════════
  async create(
    customerId: number,
    dto: CreateAppointmentDto,
  ): Promise<Appointment> {
    const { workerId, serviceId, date, startTime } = dto;

    // 1) İşçi mövcuddurmu?
    const worker = await this.userRepository.findOne({
      where: { id: workerId },
    });
    if (!worker) {
      throw new NotFoundException('İşçi (usta) tapılmadı');
    }

    // 2) Xidmət mövcuddurmu?
    const service = await this.serviceRepository.findOne({
      where: { id: serviceId },
    });
    if (!service) {
      throw new NotFoundException('Xidmət tapılmadı');
    }

    // 3) Müştəri mövcuddurmu?
    const customer = await this.userRepository.findOne({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException('Müştəri tapılmadı');
    }

    // 4) endTime hesabla (startTime + service.durationInMinutes)
    const endTime = this.calculateEndTime(startTime, service.durationInMinutes);

    // 5) Double booking yoxlaması — işçinin eyni tarixdə üst-üstə düşən aktiv rezervasiyası varmı?
    const overlapping = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId })
      .andWhere('appointment.date = :date', { date })
      .andWhere('appointment.status IN (:...statuses)', {
        statuses: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
      })
      .andWhere(
        '(appointment.startTime < :endTime AND appointment.endTime > :startTime)',
        { startTime, endTime },
      )
      .getOne();

    if (overlapping) {
      throw new ConflictException(
        'Bu usta seçilmiş saat aralığında məşğuldur',
      );
    }

    // 6) Rezervasiyanı yarat və yadda saxla
    const appointment = this.appointmentRepository.create({
      customer,
      worker,
      service,
      date,
      startTime,
      endTime,
      status: AppointmentStatus.PENDING,
    });

    return this.appointmentRepository.save(appointment);
  }

 // ═══════════════════════════════════════════════════
  // Bütün rezervasiyalar (Rol əsaslı filtrləmə ilə)
  // ═══════════════════════════════════════════════════
  async findAll(user: { id: number; role: string }): Promise<Appointment[]> {
    const query = this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.customer', 'customer')
      .leftJoinAndSelect('appointment.worker', 'worker')
      // YENİ ƏLAVƏ EDİLƏN SƏTİRLƏR BURADADIR (Usta profilini gətirir)
      .leftJoinAndSelect('worker.provider', 'provider')
      .leftJoinAndSelect('appointment.service', 'service')
      .orderBy('appointment.id', 'DESC');

    // Əgər girən müştəridirsə, yalnız öz rezervasiyalarını görsün
    if (user.role === UserRole.CUSTOMER) {
      query.where('customer.id = :userId', { userId: user.id });
    } 
    // Əgər girən ustadırsa, yalnız özünə aid olanları görsün
    else if (user.role === UserRole.WORKER) {
      query.where('worker.id = :userId', { userId: user.id });
    }

    return query.getMany();
  }

  // ═══════════════════════════════════════════════════
  // Müştəri Paneli — Gələcək aktiv rezervasiyalar
  // ═══════════════════════════════════════════════════
  async findAllForCustomer(customerId: number): Promise<Appointment[]> {
    return this.appointmentRepository.find({
      where: {
        customer: { id: customerId },
        status: In([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
      },
      relations: ['service', 'worker'],
      order: {
        date: 'ASC',
        startTime: 'ASC',
      },
    });
  }

  // ═══════════════════════════════════════════════════
  // İşçi Paneli — Bugünkü təsdiqlənmiş işlər
  // ═══════════════════════════════════════════════════
  async findAllDailyForWorker(workerId: number): Promise<Appointment[]> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    return this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.service', 'service')
      .leftJoinAndSelect('appointment.customer', 'customer')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId })
      .andWhere('appointment.date = :today', { today })
      .andWhere('appointment.status = :status', {
        status: AppointmentStatus.CONFIRMED,
      })
      .orderBy('appointment.startTime', 'ASC')
      .getMany();
  }

  // ═══════════════════════════════════════════════════
  // Rezervasiya statusunu yenilə (rol əsaslı icazə)
  // ═══════════════════════════════════════════════════
  async updateStatus(
    id: number,
    user: { id: number; role: string },
    dto: UpdateStatusDto,
  ): Promise<Appointment> {
    // 1) Rezervasiyanı tap
    const appointment = await this.appointmentRepository.findOne({
      where: { id },
      relations: ['customer', 'worker', 'service'],
    });

    if (!appointment) {
      throw new NotFoundException('Rezervasiya tapılmadı');
    }

    // 2) Rol əsaslı icazə yoxlaması
    if (user.role === UserRole.CUSTOMER) {
      // Müştəri yalnız öz rezervasiyasını ləğv edə bilər
      if (appointment.customer.id !== user.id) {
        throw new ForbiddenException(
          'Siz yalnız öz rezervasiyanızı ləğv edə bilərsiniz',
        );
      }
      if (dto.status !== AppointmentStatus.CANCELLED) {
        throw new ForbiddenException(
          'Siz yalnız öz rezervasiyanızı ləğv edə bilərsiniz',
        );
      }
    } else if (user.role === UserRole.WORKER) {
      // İşçi yalnız özünə aid rezervasiyaları idarə edə bilər
      if (appointment.worker.id !== user.id) {
        throw new ForbiddenException(
          'Siz yalnız özünüzə aid rezervasiyaları idarə edə bilərsiniz',
        );
      }
    }
    // Admin — heç bir məhdudiyyət yoxdur

    // 3) Statusu yenilə və yadda saxla
    appointment.status = dto.status;
    return this.appointmentRepository.save(appointment);
  }

  // ═══════════════════════════════════════════════════
  // Yardımçı: endTime hesablama
  // ═══════════════════════════════════════════════════
  private calculateEndTime(startTime: string, durationMinutes: number): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
  }

  // ═══════════════════════════════════════════════════
  // Admin Paneli — Ümumi Statistika
  // ═══════════════════════════════════════════════════
  async getAdminStats() {
    const today = new Date().toISOString().split('T')[0];

    // 1. Ümumi qazanc (Yalnız COMPLETED olanlar)
    const revenueResult = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.service', 'service')
      .where('appointment.status = :status', { status: AppointmentStatus.COMPLETED })
      .select('SUM(service.price)', 'totalRevenue')
      .getRawOne();
      
    const totalRevenue = parseFloat(revenueResult?.totalRevenue || '0');

    // 2. Bugünkü iş sayı (Status fərq etmədən)
    const todayAppointmentsCount = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.date = :today', { today })
      .getCount();

    // 3. Ən populyar xidmət (Bütün rezervasiyalar üzrə)
    const popularServiceResult = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.service', 'service')
      .select('service.name', 'serviceName')
      .addSelect('COUNT(appointment.id)', 'count')
      .groupBy('service.id')
      .addGroupBy('service.name')
      .orderBy('count', 'DESC')
      .limit(1)
      .getRawOne();

    const popularService = popularServiceResult
      ? { name: popularServiceResult.serviceName, count: Number(popularServiceResult.count) }
      : null;

    // 4. Ən aktiv usta (Yalnız COMPLETED)
    const topWorkerResult = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.worker', 'worker')
      .where('appointment.status = :status', { status: AppointmentStatus.COMPLETED })
      .select('worker.name', 'workerName')
      .addSelect('COUNT(appointment.id)', 'count')
      .groupBy('worker.id')
      .addGroupBy('worker.name')
      .orderBy('count', 'DESC')
      .limit(1)
      .getRawOne();

    const topWorker = topWorkerResult
      ? { name: topWorkerResult.workerName, count: Number(topWorkerResult.count) }
      : null;

    return {
      totalRevenue,
      todayAppointmentsCount,
      popularService,
      topWorker,
    };
  }

  // ═══════════════════════════════════════════════════
  // Usta Paneli — Şəxsi Statistika
  // ═══════════════════════════════════════════════════
  async getWorkerStats(workerId: string | number) {
    const workerIdNum = typeof workerId === 'string' ? parseInt(workerId, 10) : workerId;
    const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const currentMonth = todayStr.substring(0, 7); // YYYY-MM

    // 1. Aylıq qazancım (Yalnız WORKER_ID, COMPLETED və cari ay)
    const revenueResult = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.service', 'service')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId: workerIdNum })
      .andWhere('appointment.status = :status', { status: AppointmentStatus.COMPLETED })
      .andWhere('appointment.date LIKE :month', { month: `${currentMonth}%` })
      .select('SUM(service.price)', 'monthlyRevenue')
      .getRawOne();

    const monthlyRevenue = parseFloat(revenueResult?.monthlyRevenue || '0');

    // 2. Bugünkü işlərim (Status fərq etmədən)
    const todayAppointmentsCount = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId: workerIdNum })
      .andWhere('appointment.date = :today', { today: todayStr })
      .getCount();

    // 3. Tamamlanmış işlərim (Yalnız COMPLETED)
    const totalCompleted = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId: workerIdNum })
      .andWhere('appointment.status = :status', { status: AppointmentStatus.COMPLETED })
      .getCount();

    return {
      monthlyRevenue,
      todayAppointmentsCount,
      totalCompleted,
    };
  }
}
