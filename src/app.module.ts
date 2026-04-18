import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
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

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig],
      validationSchema: envValidationSchema,
    }),
    JwtModule.register({
      global: true,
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
    LeasesModule
  ],
  providers: [
    
  ],
})
export class AppModule {}
