import { BadRequestException, Injectable } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { isCurrentTermsVersion } from "../../../shared/consent/institution-terms";
import { ConsentService } from "../../consent/consent.service";
import { ConsentType } from "../../consent/enums/consent-type.enum";
import type { User } from "../../users/user.entity";
import { UserService } from "../../users/user.service";
import type { InstitutionOnboardingResponseDto } from "../dto/institution-onboarding-response.dto";
import { InstitutionSlugService } from "./institution-slug.service";
import { PasswordService } from "./password.service";

/**
 * Onboarding and terms for an institution that is already logged in. Ported
 * from the gameplate's OAuthUpsertController, which took a `userId` in the
 * body and trusted a shared upsert token. Here `user` always comes from the
 * verified access token (#271).
 */
@Injectable()
export class InstitutionAccountService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly userService: UserService,
    private readonly consentService: ConsentService,
    private readonly institutionSlugService: InstitutionSlugService,
    private readonly passwordService: PasswordService,
  ) {}

  /**
   * Sets the institution name and slug once. Registration already does this,
   * so the endpoint only does work for an account created without a slug.
   * Idempotent: an account that already has a slug gets it back unchanged,
   * so a stale tab can repair its session instead of looping on the form.
   */
  async onboard(
    user: User,
    institutionName: string,
    termsVersion: string,
  ): Promise<InstitutionOnboardingResponseDto> {
    this.assertCurrentTerms(termsVersion);
    await this.recordTermsOnce(user.id, termsVersion);

    if (user.institutionSlug) {
      return {
        institutionSlug: user.institutionSlug,
        institutionName: user.institutionName ?? institutionName,
      };
    }

    const name = institutionName.trim();
    const institutionSlug =
      await this.institutionSlugService.uniqueSlugFor(name);
    await this.userService.setInstitutionOnboarding(
      user.id,
      name,
      institutionSlug,
    );
    return { institutionSlug, institutionName: name };
  }

  async acceptTerms(user: User, termsVersion: string): Promise<void> {
    this.assertCurrentTerms(termsVersion);
    await this.recordTermsOnce(user.id, termsVersion);
  }

  /**
   * Deletes the account after checking the password again, so a session
   * left open on a shared computer cannot erase the institution. The account,
   * its links, its consent records, its tokens and the events of its
   * institution go in one transaction (`UserService.delete`).
   */
  async deleteAccount(user: User, password: string): Promise<void> {
    const withHash = await this.userService.findByEmailWithPasswordHash(
      user.email,
    );
    const matches =
      withHash?.id === user.id && withHash.passwordHash
        ? await this.passwordService.verify(withHash.passwordHash, password)
        : false;
    if (!matches) {
      this.logger.warn(
        { userId: user.id },
        "Account deletion refused: wrong password",
      );
      throw new BadRequestException({
        statusCode: 400,
        code: "invalid_password",
        message: "Invalid password",
      });
    }
    await this.userService.delete(user.id);
  }

  private assertCurrentTerms(termsVersion: string): void {
    if (!isCurrentTermsVersion(termsVersion)) {
      throw new BadRequestException("Outdated terms version");
    }
  }

  /**
   * The table is append-only so that a revision adds a row. Re-submitting the
   * same text, from a double click or a replayed tab, must not add another.
   */
  private async recordTermsOnce(
    userId: string,
    version: string,
  ): Promise<void> {
    const alreadyConsented = await this.consentService.hasCurrentConsent(
      userId,
      ConsentType.InstitutionTerms,
    );
    if (alreadyConsented) return;

    await this.consentService.record(
      userId,
      ConsentType.InstitutionTerms,
      version,
    );
  }
}
