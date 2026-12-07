import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "./auth.config";
import { authorizeInstitution } from "./lib/auth/authorizeInstitution";
import { backendSessionFromGoogle } from "./lib/auth/backendSession";
import { backendUrl } from "./lib/institution/backendUrl";

/**
 * Google login is on only when both credentials are set. Compose hands the
 * container "" for an unset variable, so an empty string counts as unset.
 */
const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

/**
 * Full NextAuth config, ported from the gameplate: Credentials for the
 * password login and Google (#341). Google signs the user in, and the
 * signIn callback trades Google's ID token for the back's own session.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    /**
     * Institution password login. authorizeInstitution() calls the back,
     * and the jwt callback keeps the back's tokens in the encrypted session
     * cookie.
     */
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      authorize: authorizeInstitution,
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    /**
     * Credentials already logged in against the back inside authorize().
     * For Google, the back checks Google's ID token itself and answers with
     * its own session, which is stashed on `user` for the jwt callback that
     * runs right after. Any failure refuses the login: a session without the
     * back's tokens could not call a single institutional route.
     */
    signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      return backendSessionFromGoogle(user, account.id_token);
    },
  },
  events: {
    /**
     * Revokes the back's refresh token when the institution logs out. A
     * failure here must not block the logout itself.
     */
    async signOut(message) {
      const refreshToken =
        "token" in message ? message.token?.refreshToken : undefined;
      if (!refreshToken) return;
      try {
        await fetch(backendUrl("/auth/password/logout"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
      } catch (err) {
        console.error("[auth] refresh token revocation failed:", err);
      }
    },
  },
});
