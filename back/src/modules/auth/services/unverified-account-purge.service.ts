import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PinoLogger } from "nestjs-pino";
import { UserService } from "../../users/user.service";
import { STALE_UNVERIFIED_ACCOUNT_MS } from "./password-auth.service";

/**
 * Deletes every institution account that did not confirm the e-mail within
 * 24 hours. Without this, someone could register another institution's
 * e-mail and keep it locked. Runs every hour, so an account lives at most
 * 25 hours unconfirmed. Registration also replaces a stale account on the
 * spot, so the owner never waits for the job.
 */
@Injectable()
export class UnverifiedAccountPurgeService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly userService: UserService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR, { name: "purge-unverified-accounts" })
  async purge(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - STALE_UNVERIFIED_ACCOUNT_MS);
    const stale = await this.userService.findUnverifiedCreatedBefore(cutoff);
    for (const user of stale) {
      await this.userService.delete(user.id);
    }
    if (stale.length > 0) {
      this.logger.info(
        { deleted: stale.length },
        "Unverified accounts purged after 24 hours",
      );
    }
    return stale.length;
  }
}
