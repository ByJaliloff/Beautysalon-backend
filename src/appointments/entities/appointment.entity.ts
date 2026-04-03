import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Service } from '../../services/entities/service.entity';

export enum AppointmentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn()
  id: number;

  // Müştəri (rezervasiyanı yaradan istifadəçi)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  customer: User;

  // İşçi / Usta
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  worker: User;

  // Xidmət
  @ManyToOne(() => Service, { eager: true, onDelete: 'CASCADE' })
  service: Service;

  // Rezervasiya tarixi (YYYY-MM-DD)
  @Column({ type: 'date' })
  date: string;

  // Başlanğıc saatı (HH:mm)
  @Column({ type: 'time' })
  startTime: string;

  // Bitmə saatı (HH:mm)
  @Column({ type: 'time' })
  endTime: string;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
  })
  status: AppointmentStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
