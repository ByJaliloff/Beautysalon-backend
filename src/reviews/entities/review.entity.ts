import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Appointment } from '../../appointments/entities/appointment.entity';
import { User } from '../../users/entities/user.entity';

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  rating: number; // 1-5 arası

  @Column({ type: 'text', nullable: true })
  comment: string;

  // Hər rezervasiyaya yalnız 1 rəy verilə bilər
  @OneToOne(() => Appointment, { eager: false, onDelete: 'CASCADE' })
  @JoinColumn()
  appointment: Appointment;

  // Rəyi yazan müştəri
  @ManyToOne(() => User, { eager: false, onDelete: 'CASCADE' })
  customer: User;

  // Rəy alan işçi (usta)
  @ManyToOne(() => User, { eager: false, onDelete: 'CASCADE' })
  worker: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
