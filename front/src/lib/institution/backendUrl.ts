import { serverEnv } from "@/lib/env-server";

/** Absolute URL of a back route, for calls made by Next.js server code. */
export function backendUrl(path: string): string {
  return `${serverEnv.server.backendInternalUrl}/api/v1${path}`;
}
