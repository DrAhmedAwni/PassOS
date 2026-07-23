$ErrorActionPreference = 'Stop'
$workspace = Resolve-Path (Join-Path $PSScriptRoot '..\..')
Set-Location $workspace

corepack pnpm validate:phase2
docker compose --env-file .env.example config --quiet
