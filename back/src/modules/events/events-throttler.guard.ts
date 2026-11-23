import { type ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  type ThrottlerModuleOptions,
  type ThrottlerStorage,
} from "@nestjs/throttler";
import type { Request } from "express";
import { ConfigService } from "../../core/config/config.service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The body's sessionId, when it looks like one. Guards run before pipes. */
function sessionIdOf(request: Request): string | null {
  const sessionId: unknown = request.body?.sessionId;
  return typeof sessionId === "string" && UUID.test(sessionId)
    ? sessionId.toLowerCase()
    : null;
}

/**
 * Rate limit of POST /events, with two counters: one per client IP and one
 * per game session. Either one over its limit answers 429.
 *
 * Replaces the module throttlers with these two, so the limits of the other
 * routes never apply here. A body without a valid sessionId skips the
 * session counter. The IP counter still applies, and validation answers 400.
 */
@Injectable()
export class EventsThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly config: ConfigService,
  ) {
    super(options, storageService, reflector);
  }

  async onModuleInit(): Promise<void> {
    await super.onModuleInit();
    const { perIp, perSession, windowMs } = this.config.eventsRateLimit;
    this.throttlers = [
      { name: "events-ip", limit: perIp, ttl: windowMs },
      {
        name: "events-session",
        limit: perSession,
        ttl: windowMs,
        skipIf: (context: ExecutionContext) =>
          sessionIdOf(context.switchToHttp().getRequest()) === null,
        getTracker: (request: Record<string, unknown>) =>
          sessionIdOf(request as unknown as Request) ?? "",
      },
    ];
  }
}
