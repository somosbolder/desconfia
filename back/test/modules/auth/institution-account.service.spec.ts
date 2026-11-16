import { BadRequestException } from "@nestjs/common";
import { InstitutionAccountService } from "../../../src/modules/auth/services/institution-account.service";
import type { InstitutionSlugService } from "../../../src/modules/auth/services/institution-slug.service";
import type { ConsentService } from "../../../src/modules/consent/consent.service";
import { ConsentType } from "../../../src/modules/consent/enums/consent-type.enum";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";
import { INSTITUTION_TERMS_VERSION } from "../../../src/shared/consent/institution-terms";

function buildService() {
  const userService = {
    setInstitutionOnboarding: jest.fn(),
  } as unknown as jest.Mocked<UserService>;
  const consentService = {
    record: jest.fn(),
    hasCurrentConsent: jest.fn().mockResolvedValue(false),
  } as unknown as jest.Mocked<ConsentService>;
  const institutionSlugService = {
    uniqueSlugFor: jest.fn().mockResolvedValue("empresa-nova"),
  } as unknown as jest.Mocked<InstitutionSlugService>;

  const service = new InstitutionAccountService(
    userService,
    consentService,
    institutionSlugService,
  );
  return { service, userService, consentService, institutionSlugService };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    role: Role.Institution,
    institutionSlug: null,
    institutionName: null,
    ...overrides,
  } as User;
}

describe("InstitutionAccountService", () => {
  describe("onboard", () => {
    it("derives the slug from the name for an account without one", async () => {
      const { service, userService, institutionSlugService } = buildService();

      await expect(
        service.onboard(user(), " Empresa Nova ", INSTITUTION_TERMS_VERSION),
      ).resolves.toEqual({
        institutionSlug: "empresa-nova",
        institutionName: "Empresa Nova",
      });
      expect(institutionSlugService.uniqueSlugFor).toHaveBeenCalledWith(
        "Empresa Nova",
      );
      expect(userService.setInstitutionOnboarding).toHaveBeenCalledWith(
        "user-1",
        "Empresa Nova",
        "empresa-nova",
      );
    });

    it("returns the existing slug unchanged for an onboarded account", async () => {
      const { service, userService } = buildService();

      await expect(
        service.onboard(
          user({ institutionSlug: "empresa-a", institutionName: "Empresa A" }),
          "Outro Nome",
          INSTITUTION_TERMS_VERSION,
        ),
      ).resolves.toEqual({
        institutionSlug: "empresa-a",
        institutionName: "Empresa A",
      });
      expect(userService.setInstitutionOnboarding).not.toHaveBeenCalled();
    });

    it("records the terms acceptance", async () => {
      const { service, consentService } = buildService();

      await service.onboard(user(), "Empresa Nova", INSTITUTION_TERMS_VERSION);

      expect(consentService.record).toHaveBeenCalledWith(
        "user-1",
        ConsentType.InstitutionTerms,
        INSTITUTION_TERMS_VERSION,
      );
    });

    it("refuses an outdated terms version", async () => {
      const { service, userService } = buildService();

      await expect(
        service.onboard(user(), "Empresa Nova", "2020-01-01"),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(userService.setInstitutionOnboarding).not.toHaveBeenCalled();
    });
  });

  describe("acceptTerms", () => {
    it("does not add a second row when a live acceptance already stands", async () => {
      const { service, consentService } = buildService();
      consentService.hasCurrentConsent.mockResolvedValue(true);

      await service.acceptTerms(user(), INSTITUTION_TERMS_VERSION);

      expect(consentService.record).not.toHaveBeenCalled();
    });
  });
});
