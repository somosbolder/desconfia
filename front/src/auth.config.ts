import type { NextAuthConfig } from "next-auth";
import NextAuth from "next-auth";

/** Fields the Credentials provider in auth.ts returns from the back's login. */
export interface BackendSessionUser {
  backendId: string;
  backendRole: "player" | "institution" | "admin";
  institutionSlug: string | null;
  institutionName: string | null;
  termsAccepted: boolean;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

/** What a page may change in the session through `update()`. */
interface SessionUpdate {
  institutionSlug?: string;
  institutionName?: string;
  termsAccepted?: boolean;
}

/**
 * Edge-safe half of the NextAuth v5 split, ported from the gameplate. The
 * middleware imports only this file, so it never loads a provider. auth.ts
 * spreads this config and adds the Credentials provider.
 *
 * Both halves share these callbacks. Every field the middleware gates on
 * must be set here, or it reads as undefined on every request and the gate
 * never opens.
 */
export const authConfig = {
  providers: [],
  pages: {
    signIn: "/login",
  },
  session: {
    // JWT strategy, no database adapter. The User table belongs to the back.
    strategy: "jwt",
  },
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        const backend = user as typeof user & Partial<BackendSessionUser>;
        token.userId = backend.backendId;
        token.role = backend.backendRole;
        token.institutionSlug = backend.institutionSlug ?? null;
        token.institutionName = backend.institutionName ?? null;
        token.termsAccepted = backend.termsAccepted ?? false;
        token.accessToken = backend.accessToken;
        token.accessTokenExpiresAt = backend.accessTokenExpiresAt;
        token.refreshToken = backend.refreshToken;
      }

      // Sent by the onboarding and terms pages after the back recorded the
      // change, so the session reflects it without a new login. termsAccepted
      // only ever goes to true here: retiring an acceptance is the back's
      // call, at the next login.
      if (trigger === "update" && session) {
        const update = session as SessionUpdate;
        if (update.institutionSlug) {
          token.institutionSlug = update.institutionSlug;
        }
        if (update.institutionName) {
          token.institutionName = update.institutionName;
        }
        if (update.termsAccepted === true) token.termsAccepted = true;
      }

      // The session cannot outlive the back's access token: every call to
      // the back would fail with 401. Returning null ends the session and
      // the middleware sends the user to /login.
      if (
        token.accessTokenExpiresAt &&
        Date.parse(token.accessTokenExpiresAt) <= Date.now()
      ) {
        return null;
      }
      return token;
    },
    session({ session, token }) {
      if (token.userId) session.user.id = token.userId;
      if (token.role) session.user.role = token.role;
      session.user.institutionSlug = token.institutionSlug ?? null;
      session.user.institutionName = token.institutionName ?? null;
      session.user.termsAccepted = token.termsAccepted ?? false;
      return session;
    },
  },
} satisfies NextAuthConfig;

/** NextAuth built from the edge-safe config only, for middleware.ts. */
export const { auth } = NextAuth(authConfig);
