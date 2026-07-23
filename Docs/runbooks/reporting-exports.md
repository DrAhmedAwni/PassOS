# Reporting and export operations

Never label Scan Attempts or Allow Decisions as attendance, Movement, or occupancy.
Display definition version, site timezone, freshness, and confidence. Partial offline
sync and open reconciliation must lower confidence visibly.

Exports run tenant-bounded with the same authorization and filters as the screen,
require recent step-up, neutralize spreadsheet formulas, produce short-lived download
links, and are audited. On backlog/failure, keep authoritative evidence unchanged,
show a failed/stale state, retry idempotently, and never broaden fields or scope.
