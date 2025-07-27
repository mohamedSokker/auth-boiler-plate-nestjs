import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import * as cookieParser from 'cookie-parser';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());

  const configService = app.get(ConfigService);

  if (process.env.NODE_ENV === 'production') {
    app.enableCors({
      origin: [''],
      credentials: true,
    });
  } else {
    app.enableCors({
      origin: ['http://192.168.1.13:5173', 'http://localhost:5173'],
      credentials: true,
    });
  }

  const config = new DocumentBuilder()
    .setTitle('Authentication API')
    .setDescription(
      'API for login, signup, token refresh, and logout, user (protected route)',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addServer(configService.getOrThrow('BASE_URL'))
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 7000);
}
bootstrap();
