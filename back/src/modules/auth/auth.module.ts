import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConsentModule } from "../consent/consent.module";
import { UsersModule } from "../users/users.module";
import { InstitutionAccountController } from "./controllers/institution-account.controller";
import { PasswordAuthController } from "./controllers/password-auth.controller";
import { RefreshToken } from "./entities/refresh-token.entity";
import { InstitutionAccountService } from "./services/institution-account.service";
import { InstitutionSlugService } from "./services/institution-slug.service";
import { PasswordService } from "./services/password.service";
import { PasswordAuthService } from "./services/password-auth.service";
import { TokenService } from "./services/token.service";
import { JwtAccessStrategy } from "./strategies/jwt-access.strategy";

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({}),
    TypeOrmModule.forFeature([RefreshToken]),
    UsersModule,
    ConsentModule,
  ],
  controllers: [PasswordAuthController, InstitutionAccountController],
  providers: [
    TokenService,
    JwtAccessStrategy,
    PasswordService,
    PasswordAuthService,
    InstitutionSlugService,
    InstitutionAccountService,
  ],
  exports: [TokenService, PasswordService],
})
export class AuthModule {}
