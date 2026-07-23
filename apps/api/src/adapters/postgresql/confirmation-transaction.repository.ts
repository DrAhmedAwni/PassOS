export const confirmationTransactionLockSql = `
  SELECT
    opportunity.id,
    opportunity.status,
    opportunity.version,
    opportunity.expires_at,
    reservation.status AS reservation_status,
    pass.status AS pass_status
  FROM confirmation_opportunities AS opportunity
  JOIN credential_usage_reservations AS reservation
    ON reservation.tenant_id = opportunity.tenant_id
   AND reservation.id = opportunity.reservation_id
  JOIN passes AS pass
    ON pass.tenant_id = opportunity.tenant_id
   AND pass.id = opportunity.pass_id
  WHERE opportunity.tenant_id = $1
    AND opportunity.decision_id = $2
  FOR UPDATE OF opportunity, reservation, pass
` as const;

export const occupancyProjectionLockSql = `
  SELECT id, count, source_movement_position, version
  FROM occupancy_projections
  WHERE tenant_id = $1
    AND organization_id = $2
    AND site_id = $3
  FOR UPDATE
` as const;
