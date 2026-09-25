import { Injectable } from "@nestjs/common";
import { z } from "zod";

const schema = z.object({
  BACKEND_PORT: z.coerce.number().default(3001),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  // Deployment environment, distinct from NODE_ENV: staging runs with
  // NODE_ENV=production (optimized build) but must still tag its PostHog
  // events as "staging" — staging and production share one project.
  APP_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  DATABASE_URL: z.string().url(),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  POSTHOG_API_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().default("https://us.i.posthog.com"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("debug"),
});

@Injectable()
export class ConfigService {
  private config: z.infer<typeof schema>;

  constructor() {
    this.config = schema.parse({
      BACKEND_PORT: process.env.BACKEND_PORT,
      NODE_ENV: process.env.NODE_ENV,
      APP_ENV: process.env.APP_ENV,
      DATABASE_URL: process.env.DATABASE_URL,
      FRONTEND_URL: process.env.FRONTEND_URL,
      POSTHOG_API_KEY: process.env.POSTHOG_API_KEY,
      POSTHOG_HOST: process.env.POSTHOG_HOST,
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
  get posthogApiKey() {
    return this.config.POSTHOG_API_KEY;
  }
  get posthogHost() {
    return this.config.POSTHOG_HOST;
  }
  get logLevel() {
    return this.config.LOG_LEVEL;
  }
}
