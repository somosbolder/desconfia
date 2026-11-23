import { type ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RolesGuard } from "../../../src/modules/auth/guards/roles.guard";
import { Role } from "../../../src/modules/users/enums/role.enum";

function contextFor(role: Role | undefined): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { role } : undefined }),
    }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard", () => {
  function guardRequiring(roles: Role[] | undefined) {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(roles),
    } as unknown as Reflector;
    return new RolesGuard(reflector);
  }

  it("lets any request through a route without @Roles", () => {
    expect(guardRequiring(undefined).canActivate(contextFor(undefined))).toBe(
      true,
    );
  });

  it("lets an institution through an institution route", () => {
    expect(
      guardRequiring([Role.Institution]).canActivate(
        contextFor(Role.Institution),
      ),
    ).toBe(true);
  });

  it("refuses a player on an institution route with 403", () => {
    expect(() =>
      guardRequiring([Role.Institution]).canActivate(contextFor(Role.Player)),
    ).toThrow(ForbiddenException);
  });
});
