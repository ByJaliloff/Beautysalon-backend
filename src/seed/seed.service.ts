import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User, UserRole } from '../users/entities/user.entity';
import { Provider } from '../providers/entities/provider.entity';
import { Service } from '../services/entities/service.entity';
import { Appointment, AppointmentStatus } from '../appointments/entities/appointment.entity';
import { Review } from '../reviews/entities/review.entity';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Provider) private readonly providerRepository: Repository<Provider>,
    @InjectRepository(Service) private readonly serviceRepository: Repository<Service>,
    @InjectRepository(Appointment) private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(Review) private readonly reviewRepository: Repository<Review>,
  ) {}

  async runSeed(): Promise<string> {
    const serviceCount = await this.serviceRepository.count();
    if (serviceCount > 0) {
      return 'Baza artıq doludur';
    }

    const defaultPassword = await bcrypt.hash('123456', 10);

    // 1. 10 ədəd populyar salon xidməti
    const servicesData = [
      { name: 'Kişi Saç Kəsimi', description: 'Standart kişi saç kəsimi', durationInMinutes: 30, price: 15 },
      { name: 'Saqqal Kəsimi', description: 'Saqqalın formaya salınması', durationInMinutes: 20, price: 10 },
      { name: 'Qadın Saç Kəsimi', description: 'Standart qadın saç kəsimi', durationInMinutes: 60, price: 30 },
      { name: 'Saç Boyama', description: 'Peşəkar saç boyama', durationInMinutes: 120, price: 50 },
      { name: 'Manikür', description: 'Klassik manikür xidməti', durationInMinutes: 45, price: 20 },
      { name: 'Pedikür', description: 'Klassik pedikür xidməti', durationInMinutes: 45, price: 25 },
      { name: 'Makiyaj', description: 'Ziyafət və günlük makiyaj', durationInMinutes: 60, price: 40 },
      { name: 'Masaj', description: 'Bədən masajı (relax)', durationInMinutes: 60, price: 60 },
      { name: 'Qaş Dizaynı', description: 'Qaşların təmizlənməsi və formaya salınması', durationInMinutes: 15, price: 5 },
      { name: 'Lazer Epilyasiyası', description: 'Bütün bədən lazer epilyasiyası', durationInMinutes: 90, price: 100 },
    ];
    const savedServices = await this.serviceRepository.save(
      servicesData.map(s => this.serviceRepository.create(s))
    );

    // 2. 1 Admin və 2 Müştəri
    const admin = await this.userRepository.save(
      this.userRepository.create({
        name: 'Admin',
        email: 'admin@salon.com',
        password: defaultPassword,
        role: UserRole.ADMIN,
      })
    );

    const customer1 = await this.userRepository.save(this.userRepository.create({
      name: 'Müştəri Bir', email: 'musteri1@salon.com', password: defaultPassword, role: UserRole.CUSTOMER
    }));
    const customer2 = await this.userRepository.save(this.userRepository.create({
      name: 'Müştəri İki', email: 'musteri2@salon.com', password: defaultPassword, role: UserRole.CUSTOMER
    }));
    const customers = [customer1, customer2];

    // 3. 3 Usta (Worker)
    const workersData = [
      { name: 'Usta Əli', email: 'eli@salon.com', title: 'Bərbər' },
      { name: 'Usta Aygün', email: 'aygun@salon.com', title: 'Stilist' },
      { name: 'Usta Leyla', email: 'leyla@salon.com', title: 'Kosmetoloq' },
    ];
    
    const savedWorkers: User[] = [];
    const savedProviders: Provider[] = [];

    const workHours = [
      { day: 'Monday', start: '09:00', end: '18:00' },
      { day: 'Tuesday', start: '09:00', end: '18:00' },
      { day: 'Wednesday', start: '09:00', end: '18:00' },
      { day: 'Thursday', start: '09:00', end: '18:00' },
      { day: 'Friday', start: '09:00', end: '18:00' },
      { day: 'Saturday', start: '10:00', end: '16:00' },
    ];

    for (const w of workersData) {
      const workerUser = await this.userRepository.save(this.userRepository.create({
        name: w.name,
        email: w.email,
        password: defaultPassword,
        role: UserRole.WORKER,
      }));
      savedWorkers.push(workerUser);

      // Rastgələ 3 servis təyin edirik
      const shuffledServices = [...savedServices].sort(() => 0.5 - Math.random());
      const workerServices = shuffledServices.slice(0, 3);

      const provider = await this.providerRepository.save(this.providerRepository.create({
        name: w.name,
        email: w.email,
        title: w.title,
        user: workerUser,
        services: workerServices,
        workHours,
      }));
      savedProviders.push(provider);
    }

    // 4. 15 Keçmiş (COMPLETED) Rezervasiya
    const today = new Date();
    for (let i = 0; i < 15; i++) {
      const pastDate = new Date(today);
      pastDate.setDate(today.getDate() - (Math.floor(Math.random() * 30) + 1)); // 1-30 gün geriyə
      
      const customer = customers[Math.floor(Math.random() * customers.length)];
      const worker = savedWorkers[Math.floor(Math.random() * savedWorkers.length)];
      const workerProvider = savedProviders.find(p => p.user.id === worker.id)!;
      const service = workerProvider.services[Math.floor(Math.random() * workerProvider.services.length)];

      const appointmentDate = pastDate.toISOString().split('T')[0];
      const startHour = Math.floor(Math.random() * (17 - 10)) + 10;
      const startTime = `${String(startHour).padStart(2, '0')}:00`;
      
      const totalMinutes = startHour * 60 + service.durationInMinutes;
      const endHours = Math.floor(totalMinutes / 60) % 24;
      const endMinutes = totalMinutes % 60;
      const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;

      const appointment = await this.appointmentRepository.save(this.appointmentRepository.create({
        customer,
        worker,
        service,
        date: appointmentDate,
        startTime,
        endTime,
        status: AppointmentStatus.COMPLETED,
      }));

      // Rəy (Review) Yaratmaq
      const rating = Math.floor(Math.random() * 5) + 1; // 1-5
      const comments = ['Dəhşət', 'Normal', 'Yaxşı idi', 'Çox bəyəndim', 'Mükəmməl usta, tövsiyə edirəm'];
      
      await this.reviewRepository.save(this.reviewRepository.create({
        rating,
        comment: comments[rating - 1],
        appointment: appointment,
        customer: customer,
        worker: worker,
      }));
    }

    // 5. 5 Gələcək (PENDING) Rezervasiya
    for (let i = 0; i < 5; i++) {
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + (Math.floor(Math.random() * 10) + 1)); // 1-10 gün irəli
      
      const customer = customers[Math.floor(Math.random() * customers.length)];
      const worker = savedWorkers[Math.floor(Math.random() * savedWorkers.length)];
      const workerProvider = savedProviders.find(p => p.user.id === worker.id)!;
      const service = workerProvider.services[Math.floor(Math.random() * workerProvider.services.length)];

      const appointmentDate = futureDate.toISOString().split('T')[0];
      const startHour = Math.floor(Math.random() * (17 - 10)) + 10;
      const startTime = `${String(startHour).padStart(2, '0')}:00`;
      
      const totalMinutes = startHour * 60 + service.durationInMinutes;
      const endHours = Math.floor(totalMinutes / 60) % 24;
      const endMinutes = totalMinutes % 60;
      const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;

      await this.appointmentRepository.save(this.appointmentRepository.create({
        customer,
        worker,
        service,
        date: appointmentDate,
        startTime,
        endTime,
        status: AppointmentStatus.PENDING,
      }));
    }

    return 'Verilənlər bazası uğurla test məlumatları ilə dolduruldu!';
  }
}
