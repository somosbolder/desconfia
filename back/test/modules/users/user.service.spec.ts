import { ConflictException } from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import { QueryFailedError, type Repository } from "typeorm";
import type { User } from "../../../src/modules/users/user.entity";
import { UserService } from "../../../src/modules/users/user.service";

function uniqueViolation(constraint: string): QueryFailedError {
  return new QueryFailedError(
    "INSERT",
    [],
    Object.assign(new Error("duplicate key"), { code: "23505", constraint }),
  );
}

function serviceWith(repository: Partial<Repository<User>>): UserService {
  const logger = { info: jest.fn() } as unknown as PinoLogger;
  return new UserService(logger, repository as Repository<User>);
}

describe("UserService slug conflicts", () => {
  it("turns a duplicate slug on create into a 409", async () => {
    const service = serviceWith({
      create: jest.fn((data) => data as User),
      save: jest
        .fn()
        .mockRejectedValue(uniqueViolation("UQ_user_institution_slug")),
    });

    await expect(service.create({ institutionSlug: "x" })).rejects.toThrow(
      ConflictException,
    );
  });

  it("turns a duplicate slug on onboarding into a 409", async () => {
    const service = serviceWith({
      update: jest
        .fn()
        .mockRejectedValue(uniqueViolation("UQ_user_institution_slug")),
    });

    await expect(
      service.setInstitutionOnboarding("id", "Empresa X", "empresa-x"),
    ).rejects.toThrow(ConflictException);
  });

  it("keeps other database errors as they are", async () => {
    const error = uniqueViolation("UQ_some_other_constraint");
    const service = serviceWith({
      create: jest.fn((data) => data as User),
      save: jest.fn().mockRejectedValue(error),
    });

    await expect(service.create({})).rejects.toBe(error);
  });
});

describe("UserService.delete", () => {
  function managerWith(found: Partial<User> | null) {
    const manager = {
      findOne: jest.fn().mockResolvedValue(found),
      query: jest.fn().mockResolvedValue([[], 3]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const repository = {
      manager: {
        transaction: jest.fn((work: (m: typeof manager) => unknown) =>
          work(manager),
        ),
      },
    } as unknown as Partial<Repository<User>>;
    return { manager, service: serviceWith(repository) };
  }

  it("deletes the institution events and the account in one transaction", async () => {
    const { manager, service } = managerWith({
      id: "user-1",
      institutionSlug: "empresa-a",
    });

    await service.delete("user-1");

    expect(manager.query).toHaveBeenCalledWith(
      'DELETE FROM "game_event" WHERE "institutionSlug" = $1',
      ["empresa-a"],
    );
    expect(manager.delete).toHaveBeenCalledWith(expect.anything(), {
      id: "user-1",
    });
    expect(manager.query.mock.invocationCallOrder[0]).toBeLessThan(
      manager.delete.mock.invocationCallOrder[0],
    );
  });

  it("deletes an account without a slug and touches no event", async () => {
    const { manager, service } = managerWith({
      id: "user-1",
      institutionSlug: null,
    });

    await service.delete("user-1");

    expect(manager.query).not.toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalled();
  });

  it("does nothing for an account that no longer exists", async () => {
    const { manager, service } = managerWith(null);

    await service.delete("user-1");

    expect(manager.delete).not.toHaveBeenCalled();
  });
});
