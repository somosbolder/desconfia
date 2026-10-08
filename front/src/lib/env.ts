import { z } from "zod";

const clientSchema = z.object({
  env: z.enum(["development", "staging", "production"]).default("production"),
  posthogKey: z.string().optional(),
  posthogHost: z.string().url().default("https://us.i.posthog.com"),
});

const clientEnv = clientSchema.parse({
  // A Docker build arg the CD does not set reaches `next build` as "" instead
  // of leaving the variable unset. Treat it as unset so the defaults apply.
  env: process.env.NEXT_PUBLIC_ENV || undefined,
  posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY || undefined,
  posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST || undefined,
});

export const env = {
  client: clientEnv,
};
