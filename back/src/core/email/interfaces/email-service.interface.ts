/**
 * What the back sends by e-mail. Ported from the gameplate, which also sent
 * magic links and welcome mails. DesconfIA sends the e-mail confirmation at
 * registration and the password reset (#271), and the two e-mails of the
 * account approval (#382).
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

  /** Tells the Bolder that a new institution account waits for release. */
  sendApprovalRequestEmail(
    to: string,
    account: PendingAccountSummary,
  ): Promise<void>;

  /** Tells the institution that the Bolder released its account. */
  sendAccountApprovedEmail(email: string, loginUrl: string): Promise<void>;
}

/** What the approval request e-mail says about the new account. */
export interface PendingAccountSummary {
  email: string;
  institutionName: string | null;
  /** How the account was created: "password" or "google". */
  via: "password" | "google";
  /** The command that releases the account, ready to paste. */
  approveCommand: string;
}
