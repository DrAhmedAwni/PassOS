# PassOS Client Control Center

## Who uses each surface

- **Platform Owner Portal**: the PassOS owner creates a subscribed client together
  with its compound, initial site/building, gate, and first client administrator.
  The owner controls later property changes and sees portfolio-wide analytics.
- **Client Control Center**: the subscribed client's administrators create and
  assign resident/user and staff accounts, approve staff devices and gate scopes,
  view assigned properties read-only, monitor aggregate activity, and approve or
  revoke visible support access. They also approve or reject resident visitor
  requests; approval triggers governed Pass issuance.
- **PassOS Mobile**: residents create visitor invitations and use their Pass wallet;
  authorized staff scan at their assigned gates in the independently protected
  Staff mode. The same application supports Android and iPhone.

## Client administrator workflow

1. Sign in using the client account created during owner onboarding.
2. Confirm the compound, site/building, and gates on **Overview**. These records are
   intentionally read-only.
3. In **Users & staff**, create a resident/user or staff account and assign only an
   existing compound and site.
4. In **Staff devices**, issue a one-time enrollment code, approve the exact
   compound/site/gate scope, and assign the approved phone to a staff account.
5. Use **Visitor approvals** to approve or reject a resident request for an
   assigned property. There is no general manual Pass-creation screen.
6. Use **Access activity** for aggregate Pass, scan, and Movement oversight.
7. Use **Support access** to approve, reject, or revoke a purpose-bound support
   request.

## Security boundary

Client administrators have explicit permissions and never receive a wildcard.
The API rejects client attempts to create compounds, sites, gates, custom roles, or
platform-wide resources even if a user manually constructs a request. Resident
mobile destinations come from the active account-to-identity link and authorized
host relationship, not from user-entered property identifiers.
