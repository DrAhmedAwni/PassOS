$ErrorActionPreference = 'Continue'

$requirements = @(
  @{ Name = 'node'; Command = 'node'; Args = @('--version') },
  @{ Name = 'corepack'; Command = 'corepack'; Args = @('--version') },
  @{ Name = 'pnpm'; Command = 'pnpm'; Args = @('--version') },
  @{ Name = 'docker'; Command = 'docker'; Args = @('--version') },
  @{ Name = 'java'; Command = 'java'; Args = @('-version') },
  @{ Name = 'adb'; Command = 'adb'; Args = @('version') }
)

$failed = $false
foreach ($requirement in $requirements) {
  $command = Get-Command $requirement.Command -ErrorAction SilentlyContinue
  if (-not $command) {
    Write-Host "[MISSING] $($requirement.Name)"
    if ($requirement.Name -notin @('java', 'adb')) { $failed = $true }
    continue
  }
  $version = & $requirement.Command @($requirement.Args) 2>&1 | Select-Object -First 1
  Write-Host "[OK] $($requirement.Name): $version"
}

if ($failed) { exit 1 }
