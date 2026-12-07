import type { DefaultSession } from "next-auth";

type BackendRole = "player" | "institution" | "admin";

/**
 * Fields the jwt and session callbacks in auth.config.ts and auth.ts fill.
 * JWT strategy, no database adapter: the User row lives in the NestJS back.
 */
declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      role?: BackendRole;
      institutionSlug: string | null;
      institutionName: string | null;
      /**
       * Whether the account holds a live acceptance of the current Terms of
       * Use. Always assigned by the session callback: a missing claim must
       * read as false, so the terms gate holds.
       */
      termsAccepted: boolean;
    } & DefaultSession["user"];
  }
}

/**
 * The back's tokens live only in the encrypted session cookie. The session
 * callback never copies them into `Session`, so the browser never sees them.
 * Server code reads them with `getBackendAccessToken()`.
 */
interface BackendJwtFields {
  userId?: string;
  role?: BackendRole;
  institutionSlug?: string | null;
  institutionName?: string | null;
  termsAccepted?: boolean;
  accessToken?: string;
  accessTokenExpiresAt?: string;
  refreshToken?: string;
}

declare module "next-auth/jwt" {
  interface JWT extends BackendJwtFields {}
}

declare module "@auth/core/jwt" {
  interface JWT extends BackendJwtFields {}
}
