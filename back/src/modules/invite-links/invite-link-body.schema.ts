import { z } from "zod";
import { MAX_SLUG_LENGTH } from "../events/invite-cookie";

/**
 * Longest group name the form accepts. The slug is never longer, so it fits
 * the `group` filter of GET /dashboard/metrics, `^[a-z0-9_-]{1,64}$`.
 */
export const MAX_GROUP_NAME_LENGTH = 64;

/**
 * Slug shape of an institution or a group: lowercase letters and digits
 * with single hyphens between them. Same output as `toSlug`.
 */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * The institution slug comes from a name of up to 100 characters, so it can
 * pass 64. It has the same limit as the `gp_invite` cookie.
 */
const institutionSlug = z.string().max(MAX_SLUG_LENGTH).regex(SLUG);
const groupSlug = z.string().max(MAX_GROUP_NAME_LENGTH).regex(SLUG);

/** Body of POST /invite-links. The back derives the slug from the name. */
export const createInviteLinkBodySchema = z.strictObject({
  groupName: z.string().trim().min(1).max(MAX_GROUP_NAME_LENGTH),
});
export type CreateInviteLinkBody = z.infer<typeof createInviteLinkBodySchema>;

/**
 * Body of POST /invite-links/claim: the `institution` and `group` query
 * parameters of the link the player opened.
 */
export const claimInviteBodySchema = z.strictObject({
  institution: institutionSlug,
  group: groupSlug,
});
export type ClaimInviteBody = z.infer<typeof claimInviteBodySchema>;
