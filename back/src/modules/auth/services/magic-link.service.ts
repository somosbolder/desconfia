import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PinoLogger } from "nestjs-pino";
import { IsNull, MoreThan, type Repository } from "typeorm";
import { MagicLinkToken } from "../entities/magic-link-token.entity";
import type { MagicLinkTokenType } from "../enums/magic-link-token-type.enum";

/**
 * Single-use, expiring tokens sent by e-mail, ported from the gameplate.
 * Only the SHA-256 of a token is stored, so a database dump does not hand
 * out working links. DesconfIA uses it for the e-mail confirmation and the password reset (#271).
 *
 * Changed from the gameplate: consuming a token is a conditional update, so
 * two requests racing with the same link cannot both succeed, and a new
 * token retires the user's older unused ones of the same type.
 */
@Injectable()
export class MagicLinkService {
  constructor(
    private readonly logger: PinoLogger,
    @InjectRepository(MagicLinkToken)
    private readonly magicLinkTokenRepository: Repository<MagicLinkToken>,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  private generateRawToken(): string {
    return randomBytes(64).toString("base64url");
  }

  async createMagicLink(
    userId: string,
    type: MagicLinkTokenType,
    expiresInMinutes: number,
  ): Promise<{ rawToken: string }> {
    // Only the latest link works: an older e-mail left in the inbox is dead.
    await this.magicLinkTokenRepository.update(
      { user: { id: userId }, type, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const rawToken = this.generateRawToken();
    const token = this.magicLinkTokenRepository.create({
      token: this.hashToken(rawToken),
      type,
      user: { id: userId },
      deviceNonce: null,
      expiresAt: new Date(Date.now() + expiresInMinutes * 60 * 1000),
    });

    await this.magicLinkTokenRepository.save(token);
    this.logger.info({ userId, type }, "Magic link created");
    return { rawToken };
  }

  /**
   * Marks the token used and returns it, or returns null when it is unknown,
   * already used or expired. The update only matches a row that is still
   * unused and unexpired, so it is the single point where a token is spent.
   */
  async consume(
    rawToken: string,
    type: MagicLinkTokenType,
  ): Promise<MagicLinkToken | null> {
    const now = new Date();
    const token = await this.magicLinkTokenRepository.findOne({
      where: { token: this.hashToken(rawToken), type },
      relations: ["user"],
    });

    if (!token) {
      this.logger.warn({ type }, "Magic link token not found");
      return null;
    }

    const result = await this.magicLinkTokenRepository.update(
      { id: token.id, usedAt: IsNull(), expiresAt: MoreThan(now) },
      { usedAt: now },
    );
    if (result.affected !== 1) {
      this.logger.warn(
        { userId: token.user.id, type },
        "Magic link token already used or expired",
      );
      return null;
    }

    this.logger.info({ userId: token.user.id, type }, "Magic link consumed");
    return token;
  }
}
