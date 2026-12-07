import type { BackendSessionUser } from "@/auth.config";
import { backendUrl } from "@/lib/institution/backendUrl";

/** The back's answer to the password and Google logins. */
export interface PasswordLoginResponse {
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

/** Fields of BackendSessionUser that the back's session answer fills. */
export function backendFields(data: PasswordLoginResponse): BackendSessionUser {
  return {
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

/**
 * NextAuth signIn callback for Google (#341). The back checks Google's ID
 * token itself and answers with its own session, which is stashed on `user`
 * for the jwt callback that runs right after. Any failure refuses the login:
 * a session without the back's tokens could not call an institutional route.
 * Returns what signIn expects: true, false, or a URL to redirect to.
 */
export async function backendSessionFromGoogle(
  user: { id?: string },
  idToken: string | undefined,
): Promise<boolean | string> {
  if (!idToken) return false;

  let response: Response;
  try {
    response = await fetch(backendUrl("/auth/google/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
  } catch (err) {
    console.error("[auth] google login request failed:", err);
    return false;
  }
  if (response.status === 409) return "/login?error=email_in_use";
  if (response.status === 403) {
    const detail = (await response.json().catch(() => null)) as {
      code?: string;
    } | null;
    if (detail?.code === "account_pending_approval") {
      return "/login?error=account_pending_approval";
    }
  }
  if (!response.ok) {
    console.error(`[auth] google login refused: ${response.status}`);
    return false;
  }

  try {
    const data = (await response.json()) as PasswordLoginResponse;
    Object.assign(user, { id: data.user.id }, backendFields(data));
    return true;
  } catch (err) {
    console.error("[auth] google login response unreadable:", err);
    return false;
  }
}
