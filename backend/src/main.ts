import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configureApp(app);

    const swagger = new DocumentBuilder()
  .setTitle('Skill Evolution Network API')
  .setDescription('Complete SEN Backend API Documentation')
  .setVersion('0.1')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, swagger);

SwaggerModule.setup('docs', app, document, {
  useGlobalPrefix: true,
});
  await app.listen(config.get<number>('app.port')!);  
}
bootstrap();