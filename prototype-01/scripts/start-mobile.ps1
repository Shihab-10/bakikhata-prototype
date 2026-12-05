$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\..\mobile"
if (-not (Test-Path ".env")) { Copy-Item .env.example .env }
if (-not (Test-Path "node_modules")) { npm install }
npx expo install --fix
npx expo start --lan
