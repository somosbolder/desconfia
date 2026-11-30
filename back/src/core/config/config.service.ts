import { Injectable } from "@nestjs/common";
import { z } from "zod";

/** Compose passes an unset variable as "", which means "not configured". */
const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

/** "true" or "false". Empty or unset falls back to the default. */
const booleanFlag = (defaultValue: boolean) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .enum(["true", "false"])
      .default(defaultValue ? "true" : "false")
      .transform((value) => value === "true"),
  );

export const configSchema = z
  .object({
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
    // Signs the access tokens the back issues to institution accounts.
    JWT_SECRET: z.string().min(1),
    // Lifetime of an access token, in the `ms` format: "15m", "8h".
    JWT_EXPIRATION: z.string().default("8h"),
    JWT_ISSUER: z.string().default("desconfia"),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    LOG_LEVEL: z
      .enum(["trace", "debug", "info", "warn", "error", "fatal"])
      .default("debug"),
    // SMTP for the e-mail confirmation and password reset e-mails. Without SMTP_HOST the back uses the
    // mock e-mail service, which only logs (and, in development, logs the link).
    SMTP_HOST: optionalString,
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    EMAIL_FROM: z
      .string()
      .default("DesconfIA <nao-responda@desconfia.exemplo>"),
    // Lifetime of a password reset link, in minutes.
    PASSWORD_RESET_EXPIRATION_MINUTES: z.coerce
      .number()
      .int()
      .positive()
      .default(30),
    // Lifetime of the e-mail confirmation link sent at registration, in
    // minutes. Longer than the reset link: the institution may open the
    // e-mail only the next day.
    EMAIL_VERIFICATION_EXPIRATION_MINUTES: z.coerce
      .number()
      .int()
      .positive()
      .default(1440),
    // Express "trust proxy". The back sits behind nginx and the Next rewrite,
    // so without it every request has the proxy's IP and the per-IP rate
    // limit becomes one global bucket. The default trusts the private and
    // loopback hops of the compose networks. A number counts hops instead.
    TRUST_PROXY: z.string().min(1).default("loopback,linklocal,uniquelocal"),
    // Key of the HMAC that signs the gp_invite cookie. Without it a player
    // could forge the cookie and send events to another institution.
    INVITE_COOKIE_SECRET: z.string().min(32),
    // Rate limit of POST /events, per client IP and per game session, in
    // requests per window.
    EVENTS_RATE_LIMIT_PER_IP: z.coerce.number().int().positive().default(120),
    EVENTS_RATE_LIMIT_PER_SESSION: z.coerce
      .number()
      .int()
      .positive()
      .default(60),
    EVENTS_RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(60000),
    // OAuth client id of the Google login, the same value as the front's
    // AUTH_GOOGLE_ID. The back checks that Google issued the ID token for
    // this client. Empty turns the Google login off.
    GOOGLE_CLIENT_ID: optionalString,
    // On, a new institution account waits for the Bolder to release it
    // before it can log in (#382). On in production, off in staging.
    REGISTRATION_REQUIRES_APPROVAL: booleanFlag(false),
    // Who gets the "new account waiting" e-mail. Empty: the back only logs
    // it, and the pending accounts are listed by the approval command.
    REGISTRATION_APPROVAL_EMAIL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().email().optional(),
    ),
  })
  // A user without a password (or the reverse) is a half-done setup that
  // would only fail at the first e-mail. Refuse it at boot instead.
  .refine(
    (data) =>
      (data.SMTP_USER === undefined) === (data.SMTP_PASSWORD === undefined),
    {
      message: "SMTP_USER and SMTP_PASSWORD must be set together",
      path: ["SMTP_PASSWORD"],
    },
  );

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
      JWT_SECRET: process.env.JWT_SECRET,
      JWT_EXPIRATION: process.env.JWT_EXPIRATION,
      JWT_ISSUER: process.env.JWT_ISSUER,
      FRONTEND_URL: process.env.FRONTEND_URL,
      LOG_LEVEL: process.env.LOG_LEVEL,
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_PASSWORD: process.env.SMTP_PASSWORD,
      EMAIL_FROM: process.env.EMAIL_FROM,
      PASSWORD_RESET_EXPIRATION_MINUTES:
        process.env.PASSWORD_RESET_EXPIRATION_MINUTES,
      EMAIL_VERIFICATION_EXPIRATION_MINUTES:
        process.env.EMAIL_VERIFICATION_EXPIRATION_MINUTES,
      TRUST_PROXY: process.env.TRUST_PROXY,
      INVITE_COOKIE_SECRET: process.env.INVITE_COOKIE_SECRET,
      EVENTS_RATE_LIMIT_PER_IP: process.env.EVENTS_RATE_LIMIT_PER_IP,
      EVENTS_RATE_LIMIT_PER_SESSION: process.env.EVENTS_RATE_LIMIT_PER_SESSION,
      EVENTS_RATE_LIMIT_WINDOW_MS: process.env.EVENTS_RATE_LIMIT_WINDOW_MS,
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
      REGISTRATION_REQUIRES_APPROVAL:
        process.env.REGISTRATION_REQUIRES_APPROVAL,
      REGISTRATION_APPROVAL_EMAIL: process.env.REGISTRATION_APPROVAL_EMAIL,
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
  get jwtSecret() {
    return this.config.JWT_SECRET;
  }
  get jwtExpiration() {
    return this.config.JWT_EXPIRATION;
  }
  get jwtIssuer() {
    return this.config.JWT_ISSUER;
  }
  get frontendUrl() {
    return this.config.FRONTEND_URL;
  }
  get logLevel() {
    return this.config.LOG_LEVEL;
  }
  get smtpHost() {
    return this.config.SMTP_HOST;
  }
  get smtpPort() {
    return this.config.SMTP_PORT;
  }
  get smtpUser() {
    return this.config.SMTP_USER;
  }
  get smtpPassword() {
    return this.config.SMTP_PASSWORD;
  }
  get emailFrom() {
    return this.config.EMAIL_FROM;
  }
  get passwordResetExpirationMinutes() {
    return this.config.PASSWORD_RESET_EXPIRATION_MINUTES;
  }
  get emailVerificationExpirationMinutes() {
    return this.config.EMAIL_VERIFICATION_EXPIRATION_MINUTES;
  }
  /** Express "trust proxy": a hop count when numeric, else a list of ranges. */
  get trustProxy(): number | string {
    const value = this.config.TRUST_PROXY;
    return /^\d+$/.test(value) ? Number(value) : value;
  }
  get inviteCookieSecret() {
    return this.config.INVITE_COOKIE_SECRET;
  }
  get eventsRateLimit() {
    return {
      perIp: this.config.EVENTS_RATE_LIMIT_PER_IP,
      perSession: this.config.EVENTS_RATE_LIMIT_PER_SESSION,
      windowMs: this.config.EVENTS_RATE_LIMIT_WINDOW_MS,
    };
  }
  get googleClientId() {
    return this.config.GOOGLE_CLIENT_ID;
  }
  get registrationRequiresApproval() {
    return this.config.REGISTRATION_REQUIRES_APPROVAL;
  }
  get registrationApprovalEmail() {
    return this.config.REGISTRATION_APPROVAL_EMAIL;
  }
}
