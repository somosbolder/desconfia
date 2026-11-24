import { Injectable } from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { ConfigService } from "../../../core/config/config.service";

export interface GoogleIdentity {
  email: string;
  emailVerified: boolean;
}

/**
 * Checks a Google ID token: signature against Google's public keys, issuer,
 * expiry and audience, which must be our own OAuth client. Wrapped in its
 * own class so tests can replace it without a real Google token.
 */
@Injectable()
export class GoogleIdTokenVerifier {
  private readonly client = new OAuth2Client();

  constructor(private readonly config: ConfigService) {}

  get isConfigured(): boolean {
    return Boolean(this.config.googleClientId);
  }

  /** Resolves to null for any token Google did not issue to our client. */
  async verify(idToken: string): Promise<GoogleIdentity | null> {
    const audience = this.config.googleClientId;
    if (!audience) return null;
    try {
      const ticket = await this.client.verifyIdToken({ idToken, audience });
      const payload = ticket.getPayload();
      if (!payload?.email) return null;
      return {
        email: payload.email.trim().toLowerCase(),
        emailVerified: payload.email_verified === true,
      };
    } catch {
      return null;
    }
  }
}
