import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { Appointment, AppointmentStatus } from '../appointments/entities/appointment.entity';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
  ) {}

  // ═══════════════════════════════════════════════════
  // Yeni rəy yaratmaq
  // ═══════════════════════════════════════════════════
  async create(customerId: number, dto: CreateReviewDto): Promise<Review> {
    const { appointmentId, rating, comment } = dto;

    // 1) Rezervasiyanı tap (müştəri və işçi münasibətləri ilə)
    const appointment = await this.appointmentRepository.findOne({
      where: { id: appointmentId },
      relations: ['customer', 'worker'],
    });

    if (!appointment) {
      throw new NotFoundException('Rezervasiya tapılmadı');
    }

    // 2) Təhlükəsizlik: Bu rezervasiya müştəriyə aiddir?
    if (appointment.customer.id !== customerId) {
      throw new ForbiddenException('Bu rezervasiya sizə aid deyil');
    }

    // 3) Təhlükəsizlik: Rezervasiya tamamlanıbmı?
    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Yalnız tamamlanmış xidmətlərə rəy yaza bilərsiniz');
    }

    // 4) Təhlükəsizlik: Artıq rəy yazılıbmı?
    const existingReview = await this.reviewRepository.findOne({
      where: { appointment: { id: appointmentId } },
    });

    if (existingReview) {
      throw new ConflictException('Bu xidmət üçün artıq rəy yazmısınız');
    }

    // 5) Yeni rəy obyekti yarat və yadda saxla
    const review = this.reviewRepository.create({
      rating,
      comment,
      appointment,
      customer: appointment.customer,
      worker: appointment.worker,
    });

    return this.reviewRepository.save(review);
  }

  // ═══════════════════════════════════════════════════
  // İşçinin (ustanın) bütün rəylərini gətirmək
  // ═══════════════════════════════════════════════════
  async getWorkerReviews(workerId: number) {
    const reviews = await this.reviewRepository.find({
      where: { worker: { id: workerId } },
      relations: ['customer'], // Müştəri məlumatı gərəkdir
      order: { createdAt: 'DESC' },
    });

    const totalReviews = reviews.length;
    let averageRating = 0;

    if (totalReviews > 0) {
      const totalSum = reviews.reduce((sum, review) => sum + review.rating, 0);
      averageRating = Number((totalSum / totalReviews).toFixed(1)); // 1 ondalık hissə
    }

    // Müştəri məlumatını sadələşdirmək (təhlükəsizlik səbəbilə)
    const formattedReviews = reviews.map(review => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      customer: {
        id: review.customer.id,
        name: review.customer.name,
      },
    }));

    return {
      averageRating,
      totalReviews,
      reviews: formattedReviews,
    };
  }
}
