import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @ApiOperation({ summary: 'Yeni xidmət əlavə et' })
  @ApiResponse({ status: 201, description: 'Xidmət uğurla əlavə edildi.' })
  async createService(@Body() createServiceDto: CreateServiceDto) {
    return this.servicesService.createService(createServiceDto);
  }

  @Get()
  @ApiOperation({ summary: 'Bütün xidmətləri siyahıya al' })
  @ApiResponse({ status: 200, description: 'Sistemdəki bütün xidmətlərin siyahısı (səhifələnmiş).' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Səhifə nömrəsi (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Səhifədəki element sayı (default: 10)' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Axtarış mətni (ad və ya açıqlama üzrə)' })
  async getAllServices(@Query() query: PaginationQueryDto) {
    return this.servicesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Belirli bir hizmeti getir' })
  @ApiResponse({ status: 200, description: 'Hizmet detayı.' })
  async getService(@Param('id') id: number) {
    return this.servicesService.findById(id);
  }
}
