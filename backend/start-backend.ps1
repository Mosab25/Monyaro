$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$php = Join-Path $root 'tools\php\php.exe'

if (-not (Test-Path $php)) {
  throw "Portable PHP was not found at $php"
}

Write-Host "Starting Monyaro backend on http://localhost:8000"
Write-Host "Keep this terminal open while using the app."
& $php -S localhost:8000 -t $PSScriptRoot
