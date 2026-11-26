import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { CurrentInstitutionSlug } from "../auth/decorators/current-institution-slug.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { ZodBodyPipe } from "../events/zod-body.pipe";
import { Role } from "../users/enums/role.enum";
import type { InviteLink } from "./invite-link.entity";
import {
  type CreateInviteLinkBody,
  createInviteLinkBodySchema,
} from "./invite-link-body.schema";
import { InviteLinksService } from "./invite-links.service";

/** What the dashboard gets for each link. The front builds the URL. */
export type InviteLinkResponse = {
  id: string;
  groupName: string;
  groupSlug: string;
  createdAt: Date;
};

function toResponse(link: InviteLink): InviteLinkResponse {
  return {
    id: link.id,
    groupName: link.groupName,
    groupSlug: link.groupSlug,
    createdAt: link.createdAt,
  };
}

/**
 * The logged-in institution's own invite links. Every route reads the
 * institution from the access token, never from the request.
 */
@ApiTags("Invite links")
@ApiBearerAuth("access-token")
@ApiUnauthorizedResponse({ description: "Missing or invalid access token" })
@ApiForbiddenResponse({ description: "Not an onboarded institution" })
@Roles(Role.Institution)
@Controller("invite-links")
export class InviteLinksController {
  constructor(private readonly inviteLinks: InviteLinksService) {}

  @Get()
  @ApiOperation({ summary: "List the institution's invite links" })
  @ApiOkResponse({ description: "Newest first" })
  async list(
    @CurrentInstitutionSlug() institutionSlug: string,
  ): Promise<InviteLinkResponse[]> {
    return (await this.inviteLinks.list(institutionSlug)).map(toResponse);
  }

  @Post()
  @ApiOperation({ summary: "Create an invite link for a group" })
  @ApiOkResponse({ description: "The new link" })
  @ApiBadRequestResponse({ description: "Missing or invalid group name" })
  @ApiConflictResponse({ description: "The group already has a link" })
  async create(
    @CurrentInstitutionSlug() institutionSlug: string,
    @Body(new ZodBodyPipe(createInviteLinkBodySchema, "Invalid invite link"))
    body: CreateInviteLinkBody,
  ): Promise<InviteLinkResponse> {
    return toResponse(
      await this.inviteLinks.create(institutionSlug, body.groupName),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete one of the institution's invite links" })
  @ApiNoContentResponse({ description: "Link deleted" })
  @ApiNotFoundResponse({ description: "No such link in this institution" })
  async delete(
    @CurrentInstitutionSlug() institutionSlug: string,
    @Param("id", new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.inviteLinks.delete(id, institutionSlug);
  }
}
