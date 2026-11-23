/**
 * What the back sends by e-mail. Ported from the gameplate, which also sent
 * magic links and welcome mails. DesconfIA sends the e-mail confirmation at
 * registration and the password reset (#271).
 */
export interface IEmailService {
  sendEmailVerificationEmail(
    email: string,
    verifyUrl: string,
    expiresInMinutes: number,
  ): Promise<void>;

  sendPasswordResetEmail(
    email: string,
    resetUrl: string,
    expiresInMinutes: number,
  ): Promise<void>;
}
