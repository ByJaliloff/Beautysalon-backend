import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from '../appointments/entities/appointment.entity';

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
  ) {}

  /**
   * Verilmiş işçi və tarix üçün boş saat aralıqlarını hesablayır.
   * İş saatları: 09:00 – 18:00, slot aralığı: 30 dəqiqə.
   */
  async getAvailableSlots(workerId: number, date: string): Promise<string[]> {
    // 1) İşçinin həmin tarixdəki aktiv (PENDING / CONFIRMED) rezervasiyalarını gətir
    const appointments = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.worker', 'worker')
      .where('worker.id = :workerId', { workerId })
      .andWhere('appointment.date = :date', { date })
      .andWhere('appointment.status IN (:...statuses)', {
        statuses: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
      })
      .getMany();

    // 2) 09:00 – 17:30 arasındakı bütün 30 dəqiqəlik slotları yarat
    const WORK_START = 9 * 60;   // 09:00 → 540 dəqiqə
    const WORK_END = 18 * 60;    // 18:00 → 1080 dəqiqə
    const STEP = 30;              // 30 dəqiqəlik addım

    const allSlots: string[] = [];

    for (let minutes = WORK_START; minutes < WORK_END; minutes += STEP) {
      const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
      const mm = String(minutes % 60).padStart(2, '0');
      allSlots.push(`${hh}:${mm}`);
    }

    // 3) Dolu olan slotları çıxar
    const availableSlots = allSlots.filter((slot) => {
      // slot-un dəqiqə dəyəri
      const [slotH, slotM] = slot.split(':').map(Number);
      const slotStart = slotH * 60 + slotM;
      const slotEnd = slotStart + STEP;

      // Hər hansı bir rezervasiya ilə üst-üstə düşürmü?
      const isOccupied = appointments.some((appt) => {
        const [apptStartH, apptStartM] = appt.startTime.split(':').map(Number);
        const [apptEndH, apptEndM] = appt.endTime.split(':').map(Number);
        const apptStart = apptStartH * 60 + apptStartM;
        const apptEnd = apptEndH * 60 + apptEndM;

        // Üst-üstə düşmə şərti: slotStart < apptEnd VƏ slotEnd > apptStart
        return slotStart < apptEnd && slotEnd > apptStart;
      });

      return !isOccupied;
    });

    return availableSlots;
  }
}
