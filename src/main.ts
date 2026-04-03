import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Helmet (Təhlükəsizlik) Ayarları
  // Təməl HTTP başlıq təhlükəsizliyini təmin edirik.
  // crossOriginResourcePolicy: false edirik ki, 'uploads' qovluğundan yüklənən 
  // şəkillərin xarici frontend (React) mühitində render olmasında problem yaşanmasın.
  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    }),
  );

  // 2. CORS Ayarları
  // React frontend'indən (və ya başqa mənbələrdən) gələn sorğuların bloklanmaması üçün 
  // icazələr veririk.
  app.enableCors({
    origin: true, // və ya '*', yəni bütün mənbələr üçün açıqdır
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // 3. ValidationPipe (Qlobal Yoxlama)
  // whitelist: true -> DTO-da mövcud olmayan lazımsız/zərərli datalar avtomatik silinir
  // transform: true -> Səhifələmə (page, limit) və ya İD-lər URL-dən gələrkən avtomatik Number tipinə çevrilir
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Salon Rezervasiya Sistemi API')
    .setDescription('Salon rezervasiya sistemi üçün backend API dokumentasiyası')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
