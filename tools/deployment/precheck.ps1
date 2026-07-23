param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^.+@sha256:[a-f0-9]{64}$')]
  [string]$ImageDigest
)

$ErrorActionPreference = 'Stop'
$migrationFiles = Get-ChildItem -LiteralPath 'apps/api/src/migrations' -Filter '*.ts' |
  Where-Object Name -NotLike 'run-migrations.ts' |
  Sort-Object Name
if ($migrationFiles.Count -lt 15) {
  throw 'Expected at least 15 ordered migrations.'
}
$duplicates = $migrationFiles.BaseName |
  ForEach-Object { $_.Split('-')[0] } |
  Group-Object |
  Where-Object Count -gt 1
if ($duplicates) {
  throw "Duplicate migration prefixes: $($duplicates.Name -join ', ')"
}
Write-Output "PRECHECK_OK digest=$ImageDigest migrations=$($migrationFiles.Count)"
