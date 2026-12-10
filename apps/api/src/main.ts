import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { FiltroErrores } from './comun/filtro-errores.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  // Sin CORS_ORIGIN solo se aceptan la web de producción y el entorno local (nunca cualquier origen).
  const origenes = (process.env.CORS_ORIGIN ?? 'https://territorio-previene-web.vercel.app,http://localhost:3001,http://localhost:8081')
    .split(',').map((o) => o.trim()).filter(Boolean);
  app.enableCors({ origin: origenes });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new FiltroErrores());

  const config = new DocumentBuilder()
    .setTitle('Territorio Previene API')
    .setDescription('Contrato: docs/sdd/contracts/api.md')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
