import { z } from "zod";
import { env } from "./env";

const serverSchema = z.object({
  // Optional on purpose. ResponsiveVoice is a paid, NonCommercial service, so
  // a contributor cloning this repository will not have a key. Without one the
  // TTS route reports itself unavailable and the client narrates with the
  // browser's own speech synthesis.
  responsivevoiceApiKey: z.string().min(1).optional(),
  responsivevoiceApiUrl: z
    .string()
    .url()
    .default("https://texttospeech.responsivevoice.org/v1/text:synthesize"),
  // Where Next.js server code reaches the NestJS back. Inside Compose that is
  // the back service, http://back:3001, not localhost.
  backendInternalUrl: z.string().url().default("http://localhost:3001"),
});

let _serverEnv: z.infer<typeof serverSchema> | null = null;

function getServerEnv() {
  if (!_serverEnv) {
    _serverEnv = serverSchema.parse({
      // .env.example, Compose's ${VAR:-} and the front Dockerfile hand the
      // container "" instead of leaving the variable unset. Treat it as unset.
      responsivevoiceApiKey: process.env.RESPONSIVEVOICE_API_KEY || undefined,
      responsivevoiceApiUrl: process.env.RESPONSIVEVOICE_API_URL,
      backendInternalUrl: process.env.BACKEND_INTERNAL_URL || undefined,
    });
  }
  return _serverEnv;
}

export function resetServerEnv(): void {
  _serverEnv = null;
}

export const serverEnv = {
  ...env,
  get server() {
    return getServerEnv();
  },
};
