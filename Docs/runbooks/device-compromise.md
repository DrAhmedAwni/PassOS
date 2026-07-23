# Scanner device compromise

Immediately revoke the device and all active device credentials, disable its offline
eligibility, and preserve its encrypted local queue. Do not copy Keystore material.
Record tenant/site/access-point assignment, credential version, last seen, health,
integrity, app version, proof failures, revocation reason, actor, and correlation IDs.

Invalidate pending enrollment methods associated with the hardware, rotate server
trust material when scope warrants it, and open a security incident. Re-enrollment
requires a new short-lived code, a new device-held public key with proof of possession,
site-scoped administrator approval, current supported software, and a new assignment.
Device approval never substitutes for operator identity or an active shift.
