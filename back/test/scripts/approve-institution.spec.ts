import type { AccountApprovalService } from "../../src/modules/auth/services/account-approval.service";
import type { User } from "../../src/modules/users/user.entity";
import { runApprovalCommand } from "../../src/scripts/approve-institution";

function setup(pending: Partial<User>[] = []) {
  const service = {
    listPending: jest.fn().mockResolvedValue(pending),
    approve: jest.fn().mockResolvedValue("approved"),
  } as unknown as jest.Mocked<AccountApprovalService>;
  const lines: string[] = [];
  return { service, lines, print: (line: string) => lines.push(line) };
}

describe("runApprovalCommand", () => {
  it("lists the pending accounts when no e-mail is given", async () => {
    const { service, lines, print } = setup([
      {
        email: "a@empresa.exemplo",
        institutionName: "Empresa A",
        createdAt: new Date("2026-11-27T10:00:00.000Z"),
      },
      {
        email: "b@empresa.exemplo",
        institutionName: null,
        createdAt: new Date("2026-11-27T11:00:00.000Z"),
      },
    ]);

    await expect(runApprovalCommand(service, [], print)).resolves.toBe(0);

    expect(lines).toContain(
      "2026-11-27T10:00:00.000Z  a@empresa.exemplo  Empresa A",
    );
    expect(lines).toContain(
      "2026-11-27T11:00:00.000Z  b@empresa.exemplo  sem nome",
    );
    expect(service.approve).not.toHaveBeenCalled();
  });

  it("says so when nothing is pending", async () => {
    const { service, lines, print } = setup();

    await expect(runApprovalCommand(service, [], print)).resolves.toBe(0);
    expect(lines).toEqual(["Nenhuma conta aguardando liberação."]);
  });

  it("releases the account with the given e-mail", async () => {
    const { service, lines, print } = setup();

    await expect(
      runApprovalCommand(service, ["a@empresa.exemplo"], print),
    ).resolves.toBe(0);
    expect(service.approve).toHaveBeenCalledWith("a@empresa.exemplo");
    expect(lines[0]).toMatch(/^Conta liberada: a@empresa.exemplo/);
  });

  it("exits with 0 for an account already released", async () => {
    const { service, lines, print } = setup();
    service.approve.mockResolvedValue("already_approved");

    await expect(
      runApprovalCommand(service, ["a@empresa.exemplo"], print),
    ).resolves.toBe(0);
    expect(lines[0]).toMatch(/já estava liberada/);
  });

  it("exits with 1 for an unknown e-mail", async () => {
    const { service, print } = setup();
    service.approve.mockResolvedValue("not_found");

    await expect(
      runApprovalCommand(service, ["x@empresa.exemplo"], print),
    ).resolves.toBe(1);
  });

  it("refuses more than one argument", async () => {
    const { service, lines, print } = setup();

    await expect(
      runApprovalCommand(service, ["a@empresa.exemplo", "b"], print),
    ).resolves.toBe(2);
    expect(service.approve).not.toHaveBeenCalled();
    expect(lines[0]).toMatch(/^Uso:/);
  });
});
