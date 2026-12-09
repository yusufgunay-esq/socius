# Socius — one command from zero to a living WoW world (Windows).
# Usage: scripts\socius-up.ps1 [-Dir D:\Games\socius] [-Bots 50]
# Every step prints one line and is idempotent: a step that is already done is skipped.
param(
  [string]$Dir = "D:\Games\socius",
  [int]$Bots = 50,
  [switch]$SkipData
)
$ErrorActionPreference = "Stop"
$total = 7
function Step([int]$n, [string]$text) { Write-Host "[$n/$total] $text" }
function Fail([string]$step, [string]$log) { Write-Host "FAILED: $step (log: $log)"; exit 1 }

Step 1 "Folders and secrets"
New-Item -ItemType Directory -Force -Path "$Dir", "$Dir\secrets", "$Dir\logs" | Out-Null
if (-not (Test-Path "$Dir\secrets\mysql.txt")) {
  $bytes = New-Object byte[] 24
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  [Convert]::ToBase64String($bytes) | Set-Content "$Dir\secrets\mysql.txt"
}
Write-Host "      secrets stay in $Dir\secrets (never printed)"

Step 2 "Toolchain check"
foreach ($tool in @("cmake", "mysql")) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    Fail "toolchain ($tool missing)" "install CMake, MySQL server+dev and OpenSSL 3, then rerun (see _claude/raporlar/005-azerothcore-kurulum-rapor.md)"
  }
}

Step 3 "Source"
if (-not (Test-Path "$Dir\src\.git")) {
  git clone --depth 1 https://github.com/azerothcore/azerothcore-wotlk.git "$Dir\src" 2>&1 | Out-File "$Dir\logs\source.log"
}
if (-not (Test-Path "$Dir\src\modules\mod-playerbots")) {
  git clone --depth 1 https://github.com/mod-playerbots/mod-playerbots.git "$Dir\src\modules\mod-playerbots" 2>&1 | Out-File -Append "$Dir\logs\source.log"
}
if (-not (Test-Path "$Dir\src\modules\mod-socius")) {
  Copy-Item -Recurse (Join-Path $PSScriptRoot "..\bridges\azerothcore\mod-socius") "$Dir\src\modules\mod-socius"
}

Step 4 "Build"
if (-not (Test-Path "$Dir\build\bin\worldserver.exe")) {
  cmake -S "$Dir\src" -B "$Dir\build" -DCMAKE_INSTALL_PREFIX="$Dir" -DTOOLS=0 -DSCRIPTS=static 2>&1 | Out-File "$Dir\logs\cmake.log"
  if ($LASTEXITCODE -ne 0) { Fail "cmake configure" "$Dir\logs\cmake.log" }
  cmake --build "$Dir\build" --config Release --parallel 2>&1 | Out-File "$Dir\logs\build.log"
  if ($LASTEXITCODE -ne 0) { Fail "build" "$Dir\logs\build.log" }
}

Step 5 "Client data"
if (-not $SkipData -and -not (Test-Path "$Dir\data\dbc")) {
  $release = Invoke-RestMethod "https://api.github.com/repos/wowgaming/client-data/releases/latest"
  $asset = $release.assets | Where-Object { $_.name -like "*.zip" } | Select-Object -First 1
  Invoke-WebRequest $asset.browser_download_url -OutFile "$Dir\data.zip"
  Expand-Archive "$Dir\data.zip" -DestinationPath "$Dir\data" -Force
  Remove-Item "$Dir\data.zip"
}

Step 6 "Configs"
New-Item -ItemType Directory -Force -Path "$Dir\etc" | Out-Null
Copy-Item "$Dir\src\modules\mod-socius\conf\mod_socius.conf.dist" "$Dir\etc\modules\mod_socius.conf" -Force -ErrorAction SilentlyContinue
if (-not (Test-Path "$Dir\etc\modules")) { New-Item -ItemType Directory -Force -Path "$Dir\etc\modules" | Out-Null }
Copy-Item "$Dir\src\modules\mod-socius\conf\mod_socius.conf.dist" "$Dir\etc\modules\mod_socius.conf" -Force
$playerbots = Get-ChildItem -Recurse -Filter "playerbots.conf.dist" "$Dir\src\modules\mod-playerbots" | Select-Object -First 1
if ($playerbots) { Copy-Item $playerbots.FullName "$Dir\etc\modules\playerbots.conf" -Force }
(Get-Content "$Dir\etc\modules\playerbots.conf") -replace "^Playerbots\.MinRandomBots = .*", "Playerbots.MinRandomBots = $Bots" `
  -replace "^Playerbots\.MaxRandomBots = .*", "Playerbots.MaxRandomBots = $Bots" | Set-Content "$Dir\etc\modules\playerbots.conf"

Step 7 "Start the brain and the servers"
Start-Process -WindowStyle Hidden -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$PSScriptRoot\..\packages\socius-core`" && npm run wire -- tcp 7878 > `"$Dir\logs\wire.log`" 2>&1"
Start-Process -WindowStyle Hidden -FilePath "$Dir\bin\authserver.exe" -WorkingDirectory "$Dir\bin"
Start-Process -WindowStyle Hidden -FilePath "$Dir\bin\worldserver.exe" -WorkingDirectory "$Dir\bin"
Write-Host "      realmlist: set realmlist 127.0.0.1"
Write-Host "      create your account: account create <name> <password>"
Write-Host "DONE — logs in $Dir\logs"
