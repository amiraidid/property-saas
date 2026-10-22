import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { ErrorExceptionFilter } from './common/filters/error-exception.filter';
import { AppLogger } from './common/logging/logger';
import { Logger, PinoLogger } from 'nestjs-pino';
import { RequestInterceptor } from './common/interceptors/request.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true
  }));
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');

  // app.enableCors()
  
  app.useLogger(app.get(Logger))
  // const logger = app.get(AppLogger);
  const logger = await app.resolve(PinoLogger)
  app.useGlobalFilters(new ErrorExceptionFilter(logger));
  app.useGlobalInterceptors(new RequestInterceptor())
  await app.listen(process.env.PORT ?? 3040);
}
bootstrap();
