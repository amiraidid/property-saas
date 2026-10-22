import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production').required(),
  PORT: Joi.number().default(3040),
  API_PREFIX: Joi.string().default('api/v1'),
  DATABASE_URL: Joi.string().required(),
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().required(),
  JWT_SECRET_REFRESH: Joi.string().required(),
  JWT_EXPIRES_IN_REFRESH: Joi.string().required(),
  CLOUD_NAME: Joi.string().required(),
  CLOUD_API_KEY:Joi.string().required(),
  CLOUD_API_SECRET: Joi.string().required(),
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().required(),
  BULLMQ_HOST: Joi.string().required(),
  BULLMQ_PORT: Joi.number().required()
});
