import {
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Role } from "../../users/enums/role.enum";
import type { RequestWithUser } from "../interfaces/request-with-user.interface";

/**
 * The slug of the logged-in institution, read from the user the access token
 * resolved to. The only way an institutional route should learn which
 * institution it serves (#271). Refuses with 403 when the caller is not an
 * institution or has not finished onboarding.
 */
export const CurrentInstitutionSlug = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const { user } = ctx.switchToHttp().getRequest<RequestWithUser>();
    if (user?.role !== Role.Institution || !user.institutionSlug) {
      throw new ForbiddenException("Institution not onboarded");
    }
    return user.institutionSlug;
  },
);
