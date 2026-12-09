# Socius — stop everything socius-up started.
param([string]$Dir = "D:\Games\socius")
Get-Process worldserver, authserver -ErrorAction SilentlyContinue | Stop-Process -Force
Get-CimInstance Win32_Process -Filter "name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -like "*cli.ts wire*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Write-Host "Socius stopped (MySQL is yours: stop it with your own service manager)."
