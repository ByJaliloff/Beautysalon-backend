import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Provider } from './entities/provider.entity';
import { Service } from '../services/entities/service.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateProviderDto } from './dto/create-provider.dto';
import * as bcrypt from 'bcrypt';

import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class ProvidersService {
  constructor(
    @InjectRepository(Provider)
    private readonly providerRepository: Repository<Provider>,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
    private readonly dataSource: DataSource,
  ) {}

  async createProvider(createProviderDto: CreateProviderDto): Promise<Provider> {
    const { serviceIds, password, ...providerData } = createProviderDto;

    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Yeni istifadəçi (User) WORKER rolunda yaradılır
      const hashedPassword = await bcrypt.hash(password || 'worker123', 10);
      const newUser = queryRunner.manager.create(User, {
        name: providerData.name,
        email: providerData.email,
        password: hashedPassword,
        role: UserRole.WORKER,
      });
      const savedUser = await queryRunner.manager.save(newUser);

      // 2. Servislər tapılır (əgər göndərilibsə)
      let services: Service[] = [];
      if (serviceIds && serviceIds.length > 0) {
        services = await queryRunner.manager.find(Service, {
          where: { id: In(serviceIds) },
        });
      }

      // 3. Provider yaradılır və istifadəçiyə bağlanır
      const provider = queryRunner.manager.create(Provider, {
        ...providerData,
        services,
        user: savedUser,
      });
      
      const savedProvider = await queryRunner.manager.save(provider);
      
      await queryRunner.commitTransaction();
      return savedProvider;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException('Usta yaradılarkən xəta baş verdi. Xahiş edirik, yenidən cəhd edin.');
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(query: PaginationQueryDto, serviceId?: number) {
    const { page = 1, limit = 10, search } = query;
    const skip = (page - 1) * limit;

    const qb = this.providerRepository.createQueryBuilder('provider')
      .leftJoinAndSelect('provider.services', 'services');

    if (serviceId) {
      qb.andWhere('services.id = :serviceId', { serviceId });
    }

    if (search) {
      qb.andWhere('(provider.name ILIKE :search OR provider.title ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    qb.skip(skip).take(limit);
    qb.orderBy('provider.id', 'ASC');

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: number): Promise<Provider> {
    const provider = await this.providerRepository.findOne({ where: { id }, relations: ['services'] });
    if (!provider) {
      throw new NotFoundException(`Provider with id ${id} not found`);
    }
    return provider;
  }
}
