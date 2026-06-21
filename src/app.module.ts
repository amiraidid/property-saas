import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import appConfig from './config/app.config';
import redisConfig from './config/redis.config';
import bullmqConfig from './config/bullmq.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import cloudinaryConfig from './config/cloudinary.config';
import { envValidationSchema } from './config/validations';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './modules/users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { TenantModule } from './modules/tenants/tenants.module';
import { CompanyModule } from './modules/company/company.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { LandlordsModule } from './modules/landlords/landlords.module';
import { UnitsModule } from './modules/units/units.module';
import { LeasesModule } from './modules/leases/leases.module';
import { PaymentMethodModule } from './modules/payment-method/payment-method.module';
import { PaymantsModule } from './modules/payments/payments.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CloudinaryModule } from './infrastructure/services/cloudinary/cloudinary.module';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PdfModule } from './infrastructure/services/pdf/pdf.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { AppLogger } from './common/logging/logger';
import { LoggerModule } from 'nestjs-pino';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { RedisModule } from './infrastructure/services/redis/redis.module';
import { AppController } from './app.controller';
import { RequestIdMiddleware } from './common/middlewares/requestId.middleware';
import { ReportsModule } from './modules/reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, cloudinaryConfig, redisConfig, bullmqConfig],
      validationSchema: envValidationSchema,
    }),
    JwtModule.register({
      global: true,
    }),
    MulterModule.register({
      storage: memoryStorage(),
    }),

    EventEmitterModule.forRoot(),

    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 5
        }
      ]
    }),

    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('bull.host'),
          port: configService.get<number>('bull.port')
        }
      }),
      inject: [ConfigService]
    }),

    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production' ? {
            target: 'pino-pretty',
            options: {
              singleLine: true,
              colorize: true
            },
          } : undefined,
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        // genReqId: ,
        autoLogging: true,
        customProps: (req) => ({
          context: 'HTTP',
        }),
        serializers: {
          req(req) {
            return {
              method: req.method,
              url: req.url,
            };
          },

          res(res) {
            return {
              statusCode: res.statusCode
            };
          },
        }
      }
    }),

    // other Modules
    PrismaModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    TenantModule,
    CompanyModule,
    LandlordsModule,
    PropertiesModule,
    UnitsModule,
    LeasesModule,
    PaymentMethodModule,
    PaymantsModule,
    NotificationsModule,
    CloudinaryModule,
    PdfModule,
    TransactionsModule,
    InvoiceModule,
    AccountsModule,
    RedisModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [
    AppLogger
  ],
})
export class AppModule implements NestModule { 
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
