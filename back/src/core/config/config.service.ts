import { Injectable } from "@nestjs/common";
import { z } from "zod";

export const configSchema = z.object({
  BACKEND_PORT: z.coerce.number().default(3001),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  // Deployment environment. Staging runs with NODE_ENV=production, so
  // NODE_ENV alone cannot tell staging from production.
  APP_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  DATABASE_URL: z.string().url(),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("debug"),
});

export type Config = z.infer<typeof configSchema>;

@Injectable()
export class ConfigService {
  private readonly config: Config;

  constructor() {
    this.config = configSchema.parse({
      BACKEND_PORT: process.env.BACKEND_PORT,
      NODE_ENV: process.env.NODE_ENV,
      APP_ENV: process.env.APP_ENV,
      DATABASE_URL: process.env.DATABASE_URL,
      FRONTEND_URL: process.env.FRONTEND_URL,
      LOG_LEVEL: process.env.LOG_LEVEL,
    });
  }

  get port() {
    return this.config.BACKEND_PORT;
  }
  get nodeEnv() {
    return this.config.NODE_ENV;
  }
  get appEnv() {
    return this.config.APP_ENV;
  }
  get databaseUrl() {
    return this.config.DATABASE_URL;
  }
  get frontendUrl() {
    return this.config.FRONTEND_URL;
  }
  get logLevel() {
    return this.config.LOG_LEVEL;
  }
}
