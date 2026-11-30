import { randomUUID } from "node:crypto";
import { Global, Module } from "@nestjs/common";
import { LoggerModule as PinoLoggerModule } from "nestjs-pino";
import type { Options } from "pino-http";
import { ConfigService } from "../config/config.service";

/**
 * The pino-http options of the back. Exported so the end-to-end spec can
 * write the same logs to a stream it reads.
 */
export function pinoHttpOptions(configService: ConfigService): Options {
  const isProduction = configService.nodeEnv === "production";
  const level = configService.logLevel;

  return {
    level,
    autoLogging: true,
    quietReqLogger: true,
    genReqId: (req, res) => {
      const existingId = req.headers["x-request-id"] as string | undefined;
      const id = existingId || randomUUID();
      res.setHeader("x-request-id", id);
      return id;
    },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.headers['set-cookie']",
        "req.headers['x-magic-link-token']",
        "req.headers['x-refresh-token']",
        "res.headers['set-cookie']",
        // The player's IP, which nginx forwards. It is personal data of a
        // collaborator and has no use in the logs (#279).
        "req.headers['x-forwarded-for']",
        "req.headers['x-real-ip']",
      ],
      censor: "[REDACTED]",
    },
    transport: isProduction
      ? undefined
      : {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            singleLine: false,
          },
        },
  };
}

@Global()
@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        pinoHttp: pinoHttpOptions(configService),
      }),
    }),
  ],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
