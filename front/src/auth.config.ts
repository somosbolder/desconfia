import type { NextAuthConfig } from "next-auth";
import NextAuth from "next-auth";
import type { JWT } from "next-auth/jwt";
import { backendUrl } from "./lib/institution/backendUrl";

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

/** The part of the back's `GET /auth/institution/me` the session keeps. */
interface InstitutionProfile {
  institutionSlug: string | null;
  institutionName: string | null;
  termsAccepted: boolean;
}

/**
 * Reads the institution's profile from the back with the access token kept
 * in the session. Null when there is no token or the call fails.
 */
async function fetchInstitutionProfile(
  accessToken: string | undefined,
): Promise<InstitutionProfile | null> {
  if (!accessToken) return null;
  try {
    const response = await fetch(backendUrl("/auth/institution/me"), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as InstitutionProfile;
  } catch (err) {
    console.error("[auth] institution profile request failed:", err);
    return null;
  }
}

async function applyBackendProfile(token: JWT): Promise<void> {
  const profile = await fetchInstitutionProfile(token.accessToken);
  if (!profile) return;
  token.institutionSlug = profile.institutionSlug ?? null;
  token.institutionName = profile.institutionName ?? null;
  token.termsAccepted = profile.termsAccepted === true;
}

/**
 * Edge-safe half of the NextAuth v5 split, ported from the gameplate. The
 * middleware imports only this file, so it never loads a provider. auth.ts
 * spreads this config and adds the Credentials and Google providers.
 *
 * Both halves share these callbacks. Every field the middleware gates on
 * must be set here, or it reads as undefined on every request and the gate
 * never opens.
 */
export const authConfig = {
  providers: [],
  pages: {
    signIn: "/login",
    // A refused Google login comes back to the login page with ?error=,
    // instead of NextAuth's own error page.
    error: "/login",
  },
  session: {
    // JWT strategy, no database adapter. The User table belongs to the back.
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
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

      // The onboarding and terms pages call update() after the back recorded
      // the change. Whatever the browser sends with it is ignored: the slug,
      // the name and the acceptance come from the back, so a client cannot
      // open a gate the back has not opened. If the back cannot be read, the
      // session stays as it was.
      if (trigger === "update") {
        await applyBackendProfile(token);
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
