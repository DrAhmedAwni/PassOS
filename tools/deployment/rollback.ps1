param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('staging', 'production')]
  [string]$Environment,
  [Parameter(Mandatory = $true)]
  [string]$Reason,
  [switch]$Execute
)

$ErrorActionPreference = 'Stop'
if (-not $Execute) {
  Write-Output "DRY_RUN rollback environment=$Environment reason=$Reason"
  exit 0
}
if (-not $env:PASSOS_ROLLBACK_APPROVER) {
  throw 'PASSOS_ROLLBACK_APPROVER is required.'
}
$namespace = "passos-$Environment"
helm rollback passos --namespace $namespace --wait --timeout 10m
Write-Output "ROLLBACK_COMPLETE environment=$Environment approver=$env:PASSOS_ROLLBACK_APPROVER reason=$Reason"
