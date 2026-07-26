import type { MobileSessionContext } from '../api/mobile-api';
import type { MobilePrincipal } from './mobile-mode';

export function principalFromSession(
  session: MobileSessionContext | null,
  boundDeviceId?: string,
): MobilePrincipal {
  if (session === null || boundDeviceId === undefined) {
    return { canUsePassMode: true, staff: null };
  }
  for (const membership of session.memberships) {
    const context = membership.staffContexts.find(
      candidate => candidate.deviceId === boundDeviceId,
    );
    if (context === undefined) continue;
    const hasPermission =
      membership.permissions.includes('*') ||
      membership.permissions.includes('scanner:operate');
    const hasEntitlement = membership.entitlements.some(
      entitlement =>
        entitlement.capability === 'scans:decide' && entitlement.active,
    );
    return {
      canUsePassMode: true,
      staff: {
        accountActive: true,
        hasPermission,
        hasAuthority: membership.authority.active,
        hasEntitlement,
        deviceApproved: context.deviceApproved && context.deviceHealthy,
        operatorAuthenticated: true,
        assignmentActive: true,
        shiftActive:
          context.shiftActive &&
          context.shiftExpiresAt !== undefined &&
          Date.parse(context.shiftExpiresAt) > Date.now(),
      },
    };
  }
  return { canUsePassMode: true, staff: null };
}
