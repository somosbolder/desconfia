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
  it("deletes the account by id", async () => {
    const remove = jest.fn().mockResolvedValue({ affected: 1 });
    const service = serviceWith({ delete: remove });

    await service.delete("user-1");

    expect(remove).toHaveBeenCalledWith({ id: "user-1" });
  });
});
