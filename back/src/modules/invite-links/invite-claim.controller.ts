import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { ConfigService } from "../../core/config/config.service";
import { Public } from "../auth/decorators/public.decorator";
import { INVITE_COOKIE, signInviteCookie } from "../events/invite-cookie";
import { readPlayerCookies } from "../events/player-cookies";
import { ZodBodyPipe } from "../events/zod-body.pipe";
import {
  type ClaimInviteBody,
  claimInviteBodySchema,
} from "./invite-link-body.schema";
import { InviteLinksService } from "./invite-links.service";

/** Same lifetime as the `gp_distinct_id` cookie: 400 days. */
export const INVITE_COOKIE_MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

/**
 * - `set`: the back wrote `gp_invite` with this pair.
 * - `kept`: the player already has a valid `gp_invite`, which never changes.
 * - `unknown_link`: no institution has this pair, or it was deleted.
 * - `no_consent`: the player has not accepted the measurement yet. The
 *   front keeps the pair and claims again after the acceptance.
 */
export type ClaimStatus = "set" | "kept" | "unknown_link" | "no_consent";

/**
 * First touch of an invite link. The game sends the `institution` and
 * `group` of the link it was opened with, and the back writes the signed
 * `gp_invite` cookie that `POST /events` reads.
 *
 * Public: the player has no account. The pair counts only if it exists in
 * `invite_link`, and the cookie is written only after the measurement
 * consent of the cookie banner, as `gp_distinct_id` is.
 */
@ApiTags("Invite links")
@Public()
@Controller("invite-links/claim")
export class InviteClaimController {
  constructor(
    private readonly inviteLinks: InviteLinksService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: "Attribute the player to the invite link opened" })
  @ApiOkResponse({ schema: { example: { status: "set" } } })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async claim(
    @Body(new ZodBodyPipe(claimInviteBodySchema, "Invalid invite"))
    body: ClaimInviteBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: ClaimStatus }> {
    const secret = this.config.inviteCookieSecret;
    const { invite, measurementConsent } = readPlayerCookies(request, secret);
    if (!measurementConsent) return { status: "no_consent" };
    if (invite) return { status: "kept" };

    const pair = { institutionSlug: body.institution, groupSlug: body.group };
    if (!(await this.inviteLinks.exists(pair))) {
      return { status: "unknown_link" };
    }
    response.cookie(INVITE_COOKIE, signInviteCookie(pair, secret), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: INVITE_COOKIE_MAX_AGE_MS,
      secure: this.config.nodeEnv === "production",
    });
    return { status: "set" };
  }
}
