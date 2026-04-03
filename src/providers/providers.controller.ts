import { Controller, Get, Post, Body, Param, Query, ParseIntPipe } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@ApiTags('Providers')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Post()
  @ApiOperation({ summary: 'Yeni usta (uzman) əlavə et' })
  @ApiResponse({ status: 201, description: 'Usta uğurla əlavə edildi.' })
  async createProvider(@Body() createProviderDto: CreateProviderDto) {
    return this.providersService.createProvider(createProviderDto);
  }

  @Get()
  @ApiOperation({ summary: 'Ustaları siyahıya al' })
  @ApiResponse({ status: 200, description: 'Sistemdəki usta siyahısı (səhifələnmiş).' })
  @ApiQuery({ name: 'serviceId', required: false, type: Number, description: 'Xidmət ID-sinə görə filtrlə' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Səhifə nömrəsi (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Səhifədəki element sayı (default: 10)' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Axtarış mətni (ad və ya ixtisas üzrə)' })
  async getAllProviders(
    @Query() query: PaginationQueryDto,
    @Query('serviceId') serviceId?: string,
  ) {
    const parsedServiceId = serviceId ? parseInt(serviceId, 10) : undefined;
    return this.providersService.findAll(query, parsedServiceId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Belirli bir uzmanı getir' })
  @ApiResponse({ status: 200, description: 'Uzman detayı.' })
  async getProvider(@Param('id', ParseIntPipe) id: number) {
    return this.providersService.findById(id);
  }
}
