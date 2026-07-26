export const clientControlBoundaryMigration = {
  id: '026-client-control-boundary',
  sql: `
    INSERT INTO system_role_templates
      (code,name_en,name_ar,permissions,system_role,lifecycle)
    VALUES
      (
        'client-admin','Client Administrator','مدير العميل',
        ARRAY[
          'authenticated','accounts:manage','scanner-devices:manage',
          'operator-assignments:manage','passes:view','reports:view','support:view'
        ],true,'active'
      ),
      (
        'resident','Resident User','مستخدم مقيم',
        ARRAY['authenticated','invitations:manage','passes:view'],true,'active'
      ),
      (
        'staff','Scanning Staff','موظف مسح',
        ARRAY['authenticated','scanner:operate'],true,'active'
      )
    ON CONFLICT (code) DO UPDATE
    SET name_en=excluded.name_en,name_ar=excluded.name_ar,
        permissions=excluded.permissions,system_role=excluded.system_role,
        lifecycle=excluded.lifecycle;

    INSERT INTO role_definitions
      (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
    SELECT tenant.id,template.code,template.name_en,template.name_ar,
           template.permissions,template.system_role,template.lifecycle
    FROM tenants tenant
    CROSS JOIN system_role_templates template
    WHERE template.code IN ('client-admin','resident','staff')
      AND NOT EXISTS (
        SELECT 1 FROM account_role_assignments owner_assignment
        WHERE owner_assignment.tenant_id=tenant.id
          AND owner_assignment.role_code='owner'
          AND owner_assignment.lifecycle='active'
      )
    ON CONFLICT (tenant_id,code) DO UPDATE
    SET name_en=excluded.name_en,name_ar=excluded.name_ar,
        permissions=excluded.permissions,system_role=excluded.system_role,
        lifecycle=excluded.lifecycle,version=role_definitions.version+1,
        updated_at=now();
  `,
} as const;
