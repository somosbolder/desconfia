import { z } from "zod";

const clientSchema = z.object({
  env: z.enum(["development", "staging", "production"]).default("production"),
  posthogKey: z.string().optional(),
  posthogHost: z.string().url().default("https://us.i.posthog.com"),
});

const clientEnv = clientSchema.parse({
  env: process.env.NEXT_PUBLIC_ENV,
  posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST,
});

export const env = {
  client: clientEnv,
};
