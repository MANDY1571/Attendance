# Полный QA-прогон перед допуском в работу
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "=== Unit tests (React) ===" -ForegroundColor Cyan
npm run test:unit
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== API tests (pytest) ===" -ForegroundColor Cyan
npm run test:api
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "=== E2E (Playwright) ===" -ForegroundColor Cyan
npm run test:e2e
exit $LASTEXITCODE
