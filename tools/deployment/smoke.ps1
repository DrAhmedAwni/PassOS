param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('staging', 'production')]
  [string]$Environment
)

$ErrorActionPreference = 'Stop'
$baseVariable = "PASSOS_$($Environment.ToUpperInvariant())_BASE_URL"
$baseUrl = [Environment]::GetEnvironmentVariable($baseVariable)
if (-not $baseUrl) {
  throw "$baseVariable is required."
}
$response = Invoke-WebRequest -Uri "$baseUrl/health/readiness" -TimeoutSec 15
if ($response.StatusCode -ne 200) {
  throw "Readiness failed with $($response.StatusCode)."
}
Write-Output "SMOKE_OK environment=$Environment readiness=200"
