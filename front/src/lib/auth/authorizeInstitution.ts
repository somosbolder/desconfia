import { CredentialsSignin } from "next-auth";
import type { BackendSessionUser } from "@/auth.config";
import { backendUrl } from "@/lib/institution/backendUrl";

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

export type AuthorizedInstitution = BackendSessionUser & {
  id: string;
  email: string;
  name: string | null;
};

/**
 * Right password, but the e-mail is not confirmed yet. NextAuth hands `code`
 * to the client's signIn result, so the login page can offer a new link.
 */
export class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}

/** The back could not be reached or failed, so nothing is known about the password. */
export class ServiceUnavailable extends CredentialsSignin {
  code = "unavailable";
}

/** The back's rate limit on login attempts for this e-mail. */
export class TooManyRequests extends CredentialsSignin {
  code = "too_many_requests";
}

/**
 * Institution password login, for the Credentials provider in auth.ts. Runs
 * on the Next.js server and calls the back directly. The back answers with
 * its own tokens and the institution's identity in the body.
 *
 * A wrong password or a non-institution account gets a generic 401 from the
 * back, which becomes `null`, the "invalid credentials" answer. The failures
 * the user must tell apart from a wrong password throw a CredentialsSignin
 * with their own `code`: an unconfirmed e-mail, a rate limit, and a back
 * that is down or broken.
 */
export async function authorizeInstitution(
  credentials: Partial<Record<string, unknown>> | undefined,
): Promise<AuthorizedInstitution | null> {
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
    throw new ServiceUnavailable();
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
  if (response.status === 429) throw new TooManyRequests();
  if (response.status >= 500) {
    console.error("[auth] password login failed with", response.status);
    throw new ServiceUnavailable();
  }
  if (!response.ok) return null;

  let data: PasswordLoginResponse;
  try {
    data = (await response.json()) as PasswordLoginResponse;
  } catch (err) {
    console.error("[auth] password login response unreadable:", err);
    throw new ServiceUnavailable();
  }
  return {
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
}
