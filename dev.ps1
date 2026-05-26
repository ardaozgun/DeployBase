$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$nodeExe = $null
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
  $nodeExe = $nodeCmd.Source
}

if (-not $nodeExe) {
  $candidates = @(
    "$env:ProgramFiles\nodejs\node.exe",
    "${env:ProgramFiles(x86)}\nodejs\node.exe",
    "$env:LOCALAPPDATA\Programs\node\node.exe",
    "$env:LOCALAPPDATA\Programs\cursor\resources\app\resources\helpers\node.exe"
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) {
      $nodeExe = $p
      $env:Path = "$(Split-Path $p);$env:Path"
      break
    }
  }
}

if (-not $nodeExe) {
  Write-Host ""
  Write-Host "Node.js bulunamadi." -ForegroundColor Red
  Write-Host "1) https://nodejs.org adresinden LTS surumunu kurun"
  Write-Host "2) Terminali kapatip yeniden acin"
  Write-Host "3) Tekrar calistirin: .\dev.ps1"
  Write-Host ""
  exit 1
}

& $nodeExe server.mjs
