import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { authorizeInstitution } from "./lib/auth/authorizeInstitution";
import { backendUrl } from "./lib/institution/backendUrl";

/**
 * Full NextAuth config, ported from the gameplate with the Credentials
 * provider only. Google login is out of scope for #271, so there is no
 * Google provider and no OAuth upsert callback.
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
  ],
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
