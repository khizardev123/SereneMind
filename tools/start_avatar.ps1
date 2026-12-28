<# Starts the avatar-service natively on 127.0.0.1:8001 (non-elevated shell only). Fails safe if the dev Pinecone index is unavailable.
   .\start_avatar.ps1 -Action start|stop|status  (stop only stops the PID this script recorded) #>
param([ValidateSet('start','stop','status')][string]$Action='status')
$ErrorActionPreference='Stop'
$svc='E:\SM\Working\SereneMind\core\services\avatar-service'; $py='E:\SM\Runtimes\venvs\avatar-service\Scripts\python.exe'
$logd='E:\SM\Runtimes\logs'; $pidf="$logd\avatar.pid"; New-Item -ItemType Directory $logd -Force | Out-Null
if($Action -eq 'status'){ if(Test-Path $pidf){ $p=Get-Process -Id (Get-Content $pidf) -EA SilentlyContinue; if($p){"running pid $($p.Id)"}else{'pid file stale'} } else {'not started by this script'}; return }
if($Action -eq 'stop'){ $pf="$logd\avatar.pids"; if(Test-Path $pf){ foreach($i in ((Get-Content $pf) -split ',' | % {[int]$_})){ $c=Get-CimInstance Win32_Process -Filter "ProcessId=$i" -EA SilentlyContinue; if($c -and $c.CommandLine -match 'uvicorn' -and $c.CommandLine -match 'main:app'){ Stop-Process -Id $i -Force; "stopped $i" } else { "skipped $i (not an avatar-service uvicorn process; stale pid file)" } }; Remove-Item $pf }; Remove-Item $pidf -EA SilentlyContinue; return }
if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){ throw 'elevated shell refused' }
if(Get-NetTCPConnection -LocalPort 8001 -State Listen -EA SilentlyContinue){ throw 'port 8001 in use' }
# Pinecone fail-safe guard: expected dev index must exist and be compatible, else refuse to start (prevents auto-create / index switch).
$guard=@'
import sys
sys.path.insert(0, sys.argv[1])
from app.core.config import settings
from pinecone import Pinecone
EXP="serenemind-dev-e5"
if settings.PINECONE_INDEX_NAME!=EXP: print("GUARD FAIL: configured index is not",EXP); sys.exit(3)
if settings.RAG_SIMILARITY_THRESHOLD!=0.72: print("GUARD FAIL: threshold changed"); sys.exit(3)
pc=Pinecone(api_key=settings.PINECONE_API_KEY)
names={i.name for i in pc.list_indexes()}
if EXP not in names: print("GUARD FAIL: dev index missing"); sys.exit(3)
d=pc.describe_index(EXP)
if not (d.dimension==1024 and d.metric=="cosine" and d.status.ready): print("GUARD FAIL: incompatible/not ready"); sys.exit(3)
print("pinecone guard OK:",EXP)
'@
Set-Location $svc
$guard | & $py -I - $svc ; if($LASTEXITCODE -ne 0){ throw 'Pinecone guard failed; avatar-service not started' }
$env:PYTHONDONTWRITEBYTECODE='1'
$p=Start-Process -FilePath $py -ArgumentList '-m','uvicorn','main:app','--host','127.0.0.1','--port','8001' -WorkingDirectory $svc -PassThru -WindowStyle Hidden -RedirectStandardOutput "$logd\avatar.out.log" -RedirectStandardError "$logd\avatar.err.log"
$p.Id | Set-Content $pidf; for($k=0;$k -lt 40;$k++){ Start-Sleep 1; $l=Get-NetTCPConnection -LocalPort 8001 -State Listen -EA SilentlyContinue; if($l){break} }; if($l){ "$($p.Id),$($l[0].OwningProcess)" | Set-Content "$logd\avatar.pids"; "listening 127.0.0.1:8001 pids $($p.Id),$($l[0].OwningProcess)" } else { "WARNING: not listening after 40 s; see $logd\avatar.err.log" }
