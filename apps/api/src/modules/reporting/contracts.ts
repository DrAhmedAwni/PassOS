export const us13ReportingContracts = {
  report: {
    cursorPagination: true,
    definitions: true,
    freshness: true,
    confidence: true,
    evidenceSeparated: true,
  },
  export: {
    asynchronous: true,
    stepUpRequired: true,
    expiringDownload: true,
    csvInjectionDefense: true,
  },
  audit: { permissionSeparated: true, correlationTimeline: true, sensitiveFieldPermission: true },
} as const;
