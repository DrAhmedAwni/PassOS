import type { AuthorizationContext } from '@passos/authorization';

import type {
  VerifiedAccountMembership,
  VerifiedSessionContext,
} from './session-context.service.js';

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  params?: Record<string, string | undefined>;
  verifiedSession?: VerifiedSessionContext;
  verifiedMembership?: VerifiedAccountMembership;
  authorizationContext?: AuthorizationContext;
}
