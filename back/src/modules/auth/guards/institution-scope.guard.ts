import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Role } from "../../users/enums/role.enum";
import type { RequestWithUser } from "../interfaces/request-with-user.interface";

/** The request field that names an institution across the API. */
const SLUG_FIELD = "institutionSlug";

function slugsIn(source: unknown): unknown[] {
  if (!source || typeof source !== "object") return [];
  const record = source as Record<string, unknown>;
  return SLUG_FIELD in record ? [record[SLUG_FIELD]] : [];
}

/**
 * Tenancy guard for institution accounts (#271). Runs globally, after the JWT
 * and roles guards.
 *
 * Institutional routes read the slug from the authenticated user, through
 * `@CurrentInstitutionSlug()`, and never from the request. This guard is the
 * second line: if an institution's request names a slug anywhere, in the
 * path, the query or the body, it must be the institution's own. Any other
 * slug is refused with 403 before the handler runs, so a handler that forgets
 * the rule still cannot serve another institution's data.
 *
 * Public routes and requests without an institution user pass through.
 */
@Injectable()
export class InstitutionScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    if (!user || user.role !== Role.Institution) {
      return true;
    }

    const requested = [
      ...slugsIn(request.params),
      ...slugsIn(request.query),
      ...slugsIn(request.body),
    ];
    for (const slug of requested) {
      if (slug !== user.institutionSlug) {
        throw new ForbiddenException("Institution mismatch");
      }
    }
    return true;
  }
}
