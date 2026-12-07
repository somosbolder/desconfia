import type { PinoLogger } from "nestjs-pino";
import { STALE_UNVERIFIED_ACCOUNT_MS } from "../../../src/modules/auth/services/password-auth.service";
import { UnverifiedAccountPurgeService } from "../../../src/modules/auth/services/unverified-account-purge.service";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

describe("UnverifiedAccountPurgeService", () => {
  const now = new Date("2026-11-19T12:00:00Z");

  function build(stale: Pick<User, "id">[]) {
    const userService = {
      findUnverifiedCreatedBefore: jest.fn().mockResolvedValue(stale),
      delete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UserService>;
    const logger = { info: jest.fn() } as unknown as PinoLogger;
    return {
      service: new UnverifiedAccountPurgeService(logger, userService),
      userService,
    };
  }

  it("deletes the accounts created more than 24 hours ago", async () => {
    const { service, userService } = build([{ id: "a" }, { id: "b" }]);

    await expect(service.purge(now)).resolves.toBe(2);

    expect(userService.findUnverifiedCreatedBefore).toHaveBeenCalledWith(
      new Date(now.getTime() - STALE_UNVERIFIED_ACCOUNT_MS),
    );
    expect(userService.delete).toHaveBeenCalledWith("a");
    expect(userService.delete).toHaveBeenCalledWith("b");
  });

  it("deletes nothing when no account is stale", async () => {
    const { service, userService } = build([]);

    await expect(service.purge(now)).resolves.toBe(0);

    expect(userService.delete).not.toHaveBeenCalled();
  });
});
