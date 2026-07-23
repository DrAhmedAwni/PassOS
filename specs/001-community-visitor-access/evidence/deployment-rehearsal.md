# Deployment rehearsal

**Status:** Pending approved staging cluster, signed digest, change record, and
operators.

Use `.github/workflows/release.yml` and `tools/deployment/promote.ps1` to verify
migration precheck, 10/50/100 progressive stages, smoke at each stage, module
controls, automatic rollback, corrective roll-forward, and post-deploy checks.
Record timestamps, digest, configuration, observers, results, rollback point, and
defects. A dry run does not close T249.
