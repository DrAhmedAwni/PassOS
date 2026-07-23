param(
  [Parameter(Mandatory = $true)][string]$BaseUrl,
  [Parameter(Mandatory = $true)][string]$TenantAId,
  [Parameter(Mandatory = $true)][string]$TenantBId,
  [Parameter(Mandatory = $true)][string]$BearerToken
)

$ErrorActionPreference = 'Stop'
$headers = @{ Authorization = "Bearer $BearerToken"; 'X-Tenant-Id' = $TenantAId }
function Assert-Status([string]$Method, [string]$Path, [int[]]$Expected, [hashtable]$RequestHeaders = $headers) {
  try {
    $response = Invoke-WebRequest -Method $Method -Uri "$BaseUrl$Path" -Headers $RequestHeaders -TimeoutSec 15
    $status = $response.StatusCode
  }
  catch {
    $status = [int]$_.Exception.Response.StatusCode
  }
  if ($status -notin $Expected) { throw "$Method $Path returned $status; expected $($Expected -join ',')" }
  Write-Output "SMOKE_OK method=$Method path=$Path status=$status"
}

Assert-Status GET '/health/readiness' @(200) @{}
Assert-Status GET '/v1/invitations' @(200)
Assert-Status GET '/v1/passes' @(200)
Assert-Status GET '/v1/movements' @(200)
Assert-Status GET '/v1/reports/movements' @(200)
Assert-Status GET '/v1/audit-events' @(200)
Assert-Status GET '/v1/support-sessions' @(200, 403)
Assert-Status POST '/v1/scans/validate' @(400, 401, 403, 422)
Assert-Status POST '/v1/scans/00000000-0000-0000-0000-000000000000/confirmations' @(400, 403, 404, 409, 410, 422)
Assert-Status GET '/v1/offline-bundles/current' @(403, 404)
$crossTenant = @{ Authorization = "Bearer $BearerToken"; 'X-Tenant-Id' = $TenantBId }
Assert-Status GET '/v1/invitations' @(403) $crossTenant
