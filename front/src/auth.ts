import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig, type BackendSessionUser } from "./auth.config";
import { backendUrl } from "./lib/institution/backendUrl";

interface PasswordLoginResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: BackendSessionUser["backendRole"];
    institutionSlug: string | null;
    institutionName: string | null;
    termsAccepted: boolean;
  };
}

/**
 * Right password, but the e-mail is not confirmed yet. NextAuth hands `code`
 * to the client's signIn result, so the login page can offer a new link.
 */
class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}

/**
 * Full NextAuth config, ported from the gameplate with the Credentials
 * provider only. Google login is out of scope for #271, so there is no
 * Google provider and no OAuth upsert callback.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    /**
     * Institution password login. authorize() runs on the Next.js server and
     * calls the back directly. The back answers with its own tokens and the
     * institution's identity in the body, and the jwt callback keeps them in
     * the encrypted session cookie. A non-institution account or a wrong
     * password gets a generic 401 from the back, which becomes `null` here.
     * An unconfirmed e-mail gets a 403, which becomes EmailNotVerified.
     */
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        let response: Response;
        try {
          response = await fetch(backendUrl("/auth/password/login"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
        } catch (err) {
          console.error("[auth] password login request failed:", err);
          return null;
        }
        if (response.status === 403) {
          const detail = (await response.json().catch(() => null)) as {
            code?: string;
          } | null;
          if (detail?.code === "email_not_verified") {
            throw new EmailNotVerified();
          }
          return null;
        }
        if (!response.ok) return null;

        try {
          const data = (await response.json()) as PasswordLoginResponse;
          const user: BackendSessionUser & {
            id: string;
            email: string;
            name: string | null;
          } = {
            id: data.user.id,
            email: data.user.email,
            name: data.user.institutionName,
            backendId: data.user.id,
            backendRole: data.user.role,
            institutionSlug: data.user.institutionSlug,
            institutionName: data.user.institutionName,
            termsAccepted: data.user.termsAccepted,
            accessToken: data.accessToken,
            accessTokenExpiresAt: data.accessTokenExpiresAt,
            refreshToken: data.refreshToken,
          };
          return user;
        } catch (err) {
          console.error("[auth] password login response unreadable:", err);
          return null;
        }
      },
    }),
  ],
  events: {
    /**
     * Revokes the back's refresh token when the institution logs out, so it
     * cannot be traded for a new access token later. A failure here must not
     * block the logout itself.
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
