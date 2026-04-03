import { IsOptional, IsInt, Min, Max, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Səhifə nömrəsi tam ədəd olmalıdır' })
  @Min(1, { message: 'Səhifə nömrəsi ən azı 1 olmalıdır' })
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit tam ədəd olmalıdır' })
  @Min(1, { message: 'Limit ən azı 1 olmalıdır' })
  @Max(100, { message: 'Limit ən çox 100 ola bilər' })
  limit?: number = 10;

  @IsOptional()
  @IsString({ message: 'Axtarış mətni sətir (string) olmalıdır' })
  search?: string;
}
