<# Frontend (Next.js dev) on 127.0.0.1:3000 using the project Node 22 (process-scoped; no PATH change). Non-elevated shell only.
   .\start_web.ps1 -Action start|stop|status #>
param([ValidateSet('start','stop','status')][string]$Action='status')
$ErrorActionPreference='Stop'; $logd='E:\SM\Runtimes\logs'; $pf="$logd\web.pids"; New-Item -ItemType Directory $logd -Force | Out-Null
if($Action -eq 'status'){ Get-NetTCPConnection -LocalPort 3000 -State Listen -EA SilentlyContinue | % {"3000 listening on $($_.LocalAddress) pid $($_.OwningProcess)"}; return }
if($Action -eq 'stop'){ if(Test-Path $pf){ foreach($i in ((Get-Content $pf) -split ',' | % {[int]$_})){ $c=Get-CimInstance Win32_Process -Filter "ProcessId=$i" -EA SilentlyContinue; if($c -and $c.Name -eq 'node.exe' -and $c.CommandLine -match 'next|SereneMind\\webapp'){ Stop-Process -Id $i -Force; "stopped $i" } else { "skipped $i (not the SereneMind Next.js process; stale pid file)" } }; Remove-Item $pf }; return }
if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){ throw 'elevated shell refused' }
if(Get-NetTCPConnection -LocalPort 3000 -State Listen -EA SilentlyContinue){ throw 'port 3000 in use' }
$env:NEXT_TELEMETRY_DISABLED='1'
$p=Start-Process -FilePath 'E:\SM\Runtimes\node22\node.exe' -ArgumentList 'node_modules\next\dist\bin\next','dev','--port','3000','--hostname','127.0.0.1' -WorkingDirectory 'E:\SM\Working\SereneMind\webapp' -PassThru -WindowStyle Hidden -RedirectStandardOutput "$logd\web.out.log" -RedirectStandardError "$logd\web.err.log"
for($k=0;$k -lt 60;$k++){ Start-Sleep 1; $l=Get-NetTCPConnection -LocalPort 3000 -State Listen -EA SilentlyContinue; if($l){break} }
if($l){ "$($p.Id),$($l[0].OwningProcess)" | Set-Content $pf; "listening 127.0.0.1:3000 pids $($p.Id),$($l[0].OwningProcess)" } else { "WARNING: not listening; see $logd\web.err.log" }
