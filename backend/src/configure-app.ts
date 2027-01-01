import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

import { corsOrigin } from './config/origins.js';
import { RealtimeIoAdapter } from './realtime/realtime-io.adapter.js';

/** HTTP and socket setup shared by main.ts and the end-to-end tests. */
export function configureApp(app: INestApplication) {
  app.useWebSocketAdapter(new RealtimeIoAdapter(app, app.get(ConfigService)));
  app.use(helmet());
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // only needed if you use cookies
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
