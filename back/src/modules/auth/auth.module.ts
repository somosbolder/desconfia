import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmailModule } from "../../core/email/email.module";
import { ConsentModule } from "../consent/consent.module";
import { UsersModule } from "../users/users.module";
import { GoogleAuthController } from "./controllers/google-auth.controller";
import { InstitutionAccountController } from "./controllers/institution-account.controller";
import { PasswordAuthController } from "./controllers/password-auth.controller";
import { MagicLinkToken } from "./entities/magic-link-token.entity";
import { RefreshToken } from "./entities/refresh-token.entity";
import { AccountApprovalService } from "./services/account-approval.service";
import { EmailVerificationService } from "./services/email-verification.service";
import { GoogleAuthService } from "./services/google-auth.service";
import { GoogleIdTokenVerifier } from "./services/google-id-token.verifier";
import { InstitutionAccountService } from "./services/institution-account.service";
import { InstitutionSlugService } from "./services/institution-slug.service";
import { MagicLinkService } from "./services/magic-link.service";
import { PasswordService } from "./services/password.service";
import { PasswordAuthService } from "./services/password-auth.service";
import { PasswordResetService } from "./services/password-reset.service";
import { TokenService } from "./services/token.service";
import { UnverifiedAccountPurgeService } from "./services/unverified-account-purge.service";
import { JwtAccessStrategy } from "./strategies/jwt-access.strategy";

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({}),
    TypeOrmModule.forFeature([RefreshToken, MagicLinkToken]),
    EmailModule,
    UsersModule,
    ConsentModule,
  ],
  controllers: [
    PasswordAuthController,
    GoogleAuthController,
    InstitutionAccountController,
  ],
  providers: [
    AccountApprovalService,
    TokenService,
    JwtAccessStrategy,
    PasswordService,
    PasswordAuthService,
    PasswordResetService,
    EmailVerificationService,
    GoogleAuthService,
    GoogleIdTokenVerifier,
    MagicLinkService,
    InstitutionSlugService,
    InstitutionAccountService,
    UnverifiedAccountPurgeService,
  ],
  exports: [TokenService, PasswordService],
})
export class AuthModule {}
