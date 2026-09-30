import { Controller, Get, Query } from "@nestjs/common";
import { randomUUID } from "crypto";
import { ConfigService } from "../../core/config/config.service";
import { PostHogService } from "./posthog.service";

@Controller("posthog")
export class PostHogController {
  constructor(
    private readonly posthog: PostHogService,
    private readonly config: ConfigService,
  ) {}

  @Get("bootstrap")
  async bootstrap(@Query("distinct_id") distinctIdQuery?: string): Promise<{
    distinctId: string;
    featureFlags: Record<string, string | boolean | number>;
  }> {
    const client = this.posthog.getClient();
    const distinctId = distinctIdQuery ?? randomUUID();

    const flags = client
      ? ((await client.getAllFlags(distinctId)) as Record<
          string,
          string | boolean | number
        >)
      : {};

    // In development, inject guest_play_enabled so the frontend can test
    // without creating the flag in PostHog.
    if (this.config.nodeEnv === "development") {
      flags.guest_play_enabled = true;
    }

    return {
      distinctId,
      featureFlags: flags,
    };
  }
}
