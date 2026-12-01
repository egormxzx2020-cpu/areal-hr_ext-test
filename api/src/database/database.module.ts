import { Module, Global } from '@nestjs/common';
import { Pool, types } from 'pg';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { PG_CONNECTION } from './database.constants';

export { PG_CONNECTION };

// Возвращаем PostgreSQL DATE (OID 1082) как строку 'YYYY-MM-DD' без сдвига часовых поясов
types.setTypeParser(types.builtins.DATE, (val: string) => val);

const dbProvider = {
  provide: PG_CONNECTION,
  useFactory: (configService: ConfigService) => {
    return new Pool({
      host: configService.getOrThrow<string>('POSTGRES_HOST'),
      port: configService.get<number>('POSTGRES_PORT', 5432),
      user: configService.getOrThrow<string>('POSTGRES_USER'),
      password: configService.getOrThrow<string>('POSTGRES_PASSWORD'),
      database: configService.getOrThrow<string>('POSTGRES_DB'),
    });
  },
  inject: [ConfigService],
};

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        COOKIE_SECURE: Joi.boolean().default(false),
        POSTGRES_HOST: Joi.string().required(),
        POSTGRES_PORT: Joi.number().default(5432),
        POSTGRES_USER: Joi.string().required(),
        POSTGRES_PASSWORD: Joi.string().required(),
        POSTGRES_DB: Joi.string().required(),
        PORT: Joi.number().default(3000),
        CORS_ORIGIN: Joi.string().default('http://localhost:9000'),
        SESSION_SECRET: Joi.string().min(16).required(),
      }),
    }),
  ],
  providers: [dbProvider],
  exports: [PG_CONNECTION],
})
export class DatabaseModule {}