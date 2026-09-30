import { Controller, Get, Query } from "@nestjs/common";
import { randomUUID } from "crypto";
import { PostHogService } from "./posthog.service";

@Controller("posthog")
export class PostHogController {
  constructor(private readonly posthog: PostHogService) {}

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

    return {
      distinctId,
      featureFlags: flags,
    };
  }
}
