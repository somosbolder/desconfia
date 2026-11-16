/**
 * What the back sends by e-mail. Ported from the gameplate, which also sent
 * magic links, confirmations and welcome mails. DesconfIA sends only the
 * password reset (#271), so that is the one method here.
 */
export interface IEmailService {
  sendPasswordResetEmail(
    email: string,
    resetUrl: string,
    expiresInMinutes: number,
  ): Promise<void>;
}
