export type MobileMode = 'pass' | 'staff';

export type StaffAuthorizationContext = {
  accountActive: boolean;
  hasPermission: boolean;
  hasAuthority: boolean;
  hasEntitlement: boolean;
  deviceApproved: boolean;
  operatorAuthenticated: boolean;
  assignmentActive: boolean;
  shiftActive: boolean;
};

export type MobilePrincipal = {
  canUsePassMode: boolean;
  staff: StaffAuthorizationContext | null;
};

function hasCompleteStaffContext(
  context: StaffAuthorizationContext | null,
): context is StaffAuthorizationContext {
  return (
    context !== null &&
    context.accountActive &&
    context.hasPermission &&
    context.hasAuthority &&
    context.hasEntitlement &&
    context.deviceApproved &&
    context.operatorAuthenticated &&
    context.assignmentActive &&
    context.shiftActive
  );
}

export function availableMobileModes(
  principal: MobilePrincipal,
): readonly MobileMode[] {
  const modes: MobileMode[] = [];
  if (principal.canUsePassMode) modes.push('pass');
  if (hasCompleteStaffContext(principal.staff)) modes.push('staff');
  return modes;
}

export function authorizeMobileMode(
  principal: MobilePrincipal,
  requestedMode: MobileMode,
): MobileMode {
  if (!availableMobileModes(principal).includes(requestedMode)) {
    throw new Error(
      requestedMode === 'staff'
        ? 'MOBILE_STAFF_CONTEXT_REQUIRED'
        : 'MOBILE_PASS_CONTEXT_REQUIRED',
    );
  }
  return requestedMode;
}
