param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('staging', 'production')]
  [string]$Environment,
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^.+@sha256:[a-f0-9]{64}$')]
  [string]$ImageDigest,
  [ValidateRange(1, 50)]
  [int]$CanaryPercent = 10,
  [switch]$Execute
)

$ErrorActionPreference = 'Stop'
& "$PSScriptRoot/precheck.ps1" -ImageDigest $ImageDigest
if (-not $Execute) {
  Write-Output "DRY_RUN environment=$Environment digest=$ImageDigest canary=$CanaryPercent"
  Write-Output 'No cluster state changed. Pass -Execute only from an approved protected environment.'
  exit 0
}
if (-not $env:PASSOS_CHANGE_RECORD -or -not $env:PASSOS_RELEASE_APPROVERS) {
  throw 'PASSOS_CHANGE_RECORD and PASSOS_RELEASE_APPROVERS are required.'
}
$namespace = "passos-$Environment"
$stages = @($CanaryPercent, 50, 100) | Select-Object -Unique
try {
  foreach ($stage in $stages) {
    helm upgrade --install passos infra/helm/passos `
      --namespace $namespace --create-namespace `
      --values "infra/environments/$Environment/values.yaml" `
      --set-string "global.releaseDigest=$ImageDigest" `
      --set "global.canaryPercent=$stage" `
      --set-string "global.moduleControls=$env:PASSOS_MODULE_CONTROLS" `
      --atomic --timeout 10m
    kubectl rollout status deployment/passos-api --namespace $namespace --timeout 5m
    & "$PSScriptRoot/smoke.ps1" -Environment $Environment
    Write-Output "PROMOTION_STAGE_OK environment=$Environment traffic=$stage"
  }
  Write-Output "PROMOTED environment=$Environment digest=$ImageDigest change=$env:PASSOS_CHANGE_RECORD"
}
catch {
  Write-Error "Promotion failed: $($_.Exception.Message)"
  & "$PSScriptRoot/rollback.ps1" -Environment $Environment -Reason 'automatic-promotion-failure' -Execute
  throw
}
