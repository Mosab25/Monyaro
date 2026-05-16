$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$php = Join-Path $root 'tools\php\php.exe'
$composer = Join-Path $PSScriptRoot 'composer.phar'

if (-not (Test-Path $php)) {
  throw "Portable PHP was not found at $php"
}
if (-not (Test-Path $composer)) {
  throw "Composer was not found at $composer"
}

& $php $composer @args --working-dir $PSScriptRoot
