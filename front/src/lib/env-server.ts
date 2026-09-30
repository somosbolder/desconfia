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
});

let _serverEnv: z.infer<typeof serverSchema> | null = null;

function getServerEnv() {
  if (!_serverEnv) {
    _serverEnv = serverSchema.parse({
      // .env.example, Compose's ${VAR:-} and the front Dockerfile hand the
      // container "" instead of leaving the variable unset. Treat it as unset.
      responsivevoiceApiKey: process.env.RESPONSIVEVOICE_API_KEY || undefined,
      responsivevoiceApiUrl: process.env.RESPONSIVEVOICE_API_URL,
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
