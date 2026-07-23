# Environment overlays

Each overlay supplies non-secret deployment differences. Secrets are referenced through
`secrets.existingSecret`; secret manifests and key material are prohibited from this tree.
Production replicas are scaffold defaults, not approved capacity or availability commitments. OD-001
and OD-002 must replace them with measured values before production approval.
