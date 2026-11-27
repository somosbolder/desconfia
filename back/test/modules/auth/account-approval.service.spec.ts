import type { PinoLogger } from "nestjs-pino";
import type { ConfigService } from "../../../src/core/config/config.service";
import type { IEmailService } from "../../../src/core/email/interfaces/email-service.interface";
import { AccountApprovalService } from "../../../src/modules/auth/services/account-approval.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

function setup({
  requiresApproval = true,
  // null stands for an unset variable: undefined would take the default.
  approvalEmail = "time@bolder.exemplo" as string | null,
  account = {
    id: "user-1",
    email: "contato@empresa.exemplo",
    role: Role.Institution,
    institutionName: "Empresa Exemplo",
    isApproved: false,
  } as Partial<User> | null,
} = {}) {
  const config = {
    registrationRequiresApproval: requiresApproval,
    registrationApprovalEmail: approvalEmail ?? undefined,
    frontendUrl: "https://desconf-ia.com",
  } as ConfigService;

  const userService = {
    findByEmail: jest.fn(async (email: string) =>
      account && email === account.email ? (account as User) : null,
    ),
    markApproved: jest.fn().mockResolvedValue(undefined),
    findPendingApproval: jest.fn().mockResolvedValue([]),
  } as unknown as jest.Mocked<UserService>;

  const emailService = {
    sendEmailVerificationEmail: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
    sendApprovalRequestEmail: jest.fn().mockResolvedValue(undefined),
    sendAccountApprovedEmail: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<IEmailService>;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as jest.Mocked<PinoLogger>;

  const service = new AccountApprovalService(
    logger,
    config,
    userService,
    emailService,
  );
  return { service, userService, emailService, logger };
}

describe("AccountApprovalService", () => {
  describe("approvedOnCreation", () => {
    it("creates accounts pending when approval is required", () => {
      expect(setup().service.approvedOnCreation).toBe(false);
    });

    it("creates accounts released when approval is off", () => {
      expect(
        setup({ requiresApproval: false }).service.approvedOnCreation,
      ).toBe(true);
    });
  });

  describe("notifyPending", () => {
    it("mails the Bolder the account and the command that releases it", () => {
      const { service, emailService } = setup();

      service.notifyPending(
        {
          id: "user-1",
          email: "contato@empresa.exemplo",
          institutionName: null,
        } as User,
        "google",
      );

      expect(emailService.sendApprovalRequestEmail).toHaveBeenCalledWith(
        "time@bolder.exemplo",
        {
          email: "contato@empresa.exemplo",
          institutionName: null,
          via: "google",
          approveCommand:
            "npm run institution:approve:prod -- contato@empresa.exemplo",
        },
      );
    });

    it("only logs when REGISTRATION_APPROVAL_EMAIL is not set", () => {
      const { service, emailService, logger } = setup({
        approvalEmail: null,
      });

      service.notifyPending({ id: "user-1" } as User, "password");

      expect(emailService.sendApprovalRequestEmail).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalled();
    });

    it("does not throw when the e-mail fails", async () => {
      const { service, emailService, logger } = setup();
      emailService.sendApprovalRequestEmail.mockRejectedValue(
        new Error("SMTP down"),
      );

      expect(() =>
        service.notifyPending({ id: "user-1" } as User, "password"),
      ).not.toThrow();
      await new Promise((resolve) => setImmediate(resolve));
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe("approve", () => {
    it("releases the account and tells the institution where to log in", async () => {
      const { service, userService, emailService } = setup();

      await expect(service.approve(" Contato@Empresa.Exemplo ")).resolves.toBe(
        "approved",
      );

      expect(userService.markApproved).toHaveBeenCalledWith("user-1");
      expect(emailService.sendAccountApprovedEmail).toHaveBeenCalledWith(
        "contato@empresa.exemplo",
        "https://desconf-ia.com/login",
      );
    });

    it("keeps the account released when the e-mail fails", async () => {
      const { service, userService, emailService } = setup();
      emailService.sendAccountApprovedEmail.mockRejectedValue(
        new Error("SMTP down"),
      );

      await expect(service.approve("contato@empresa.exemplo")).resolves.toBe(
        "approved",
      );
      expect(userService.markApproved).toHaveBeenCalled();
    });

    it("changes nothing for an account already released", async () => {
      const { service, userService, emailService } = setup({
        account: {
          id: "user-1",
          email: "contato@empresa.exemplo",
          role: Role.Institution,
          isApproved: true,
        },
      });

      await expect(service.approve("contato@empresa.exemplo")).resolves.toBe(
        "already_approved",
      );
      expect(userService.markApproved).not.toHaveBeenCalled();
      expect(emailService.sendAccountApprovedEmail).not.toHaveBeenCalled();
    });

    it.each([
      ["an unknown e-mail", null],
      [
        "a player account",
        {
          id: "user-1",
          email: "contato@empresa.exemplo",
          role: Role.Player,
          isApproved: false,
        },
      ],
    ])("answers not_found for %s", async (_label, account) => {
      const { service, userService } = setup({ account });

      await expect(service.approve("contato@empresa.exemplo")).resolves.toBe(
        "not_found",
      );
      expect(userService.markApproved).not.toHaveBeenCalled();
    });
  });
});
