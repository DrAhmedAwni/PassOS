param(
  [switch]$StartDependencies
)

$ErrorActionPreference = 'Stop'
$workspace = Resolve-Path (Join-Path $PSScriptRoot '..\..')
Set-Location $workspace

corepack enable
corepack install
corepack pnpm install --frozen-lockfile

if (-not (Test-Path -LiteralPath '.env.local')) {
  Copy-Item -LiteralPath '.env.example' -Destination '.env.local'
}

if ($StartDependencies) {
  docker compose --env-file .env.local up -d
}

corepack pnpm openapi:generate
corepack pnpm validate:phase1
