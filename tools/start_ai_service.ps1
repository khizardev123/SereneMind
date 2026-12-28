<#  Starts/stops the isolated AI service. Run from a NON-elevated PowerShell.
    .\start_ai_service.ps1 -Action start|stop|status
    sm-ai-svc  : real ai-service in sm-ai-verify:1, on INTERNAL network sm-ai-internal only (no egress, no published port),
                 non-root, read-only rootfs + mounts, caps dropped, no-new-privileges, 1 CPU / 1 GB / 64 pids, no credentials.
    sm-ai-relay: python TCP relay (no model/creds) on sm-ai-internal + default bridge; publishes 127.0.0.1:8000 only.  #>
param([ValidateSet('start','stop','status')][string]$Action='status')
$ErrorActionPreference='Continue'
if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){ throw 'elevated shell refused' }
$img='sm-ai-verify:1'; $net='sm-ai-internal'
if($Action -eq 'stop'){ docker rm -f sm-ai-relay sm-ai-svc 2>&1 | % {"$_"}; docker network rm $net 2>&1 | % {"$_"}; return }
if($Action -eq 'status'){ docker ps -a --filter name=sm-ai- --format '{{.Names}} {{.Status}} {{.Ports}}'; return }
$expect='4FF67F46F54BBBE0D14852113BBDAD323CD11524C802C46A007A929491F2B18B'
$src='E:\SM\Working\SereneMind\core\ml\models\unified_mental_health.joblib'
if((Get-FileHash $src -Algorithm SHA256).Hash -ne $expect){ throw 'model hash mismatch' }
if(Get-NetTCPConnection -LocalPort 8000 -State Listen -EA SilentlyContinue){ throw 'port 8000 in use' }
if(docker ps -a --filter name=sm-ai- -q){ throw 'sm-ai-* containers already exist; run -Action stop first' }
$run="E:\SM\Runtimes\_sandbox_docker\aisvc_$(Get-Date -Format yyyyMMdd_HHmmss)"; $ro="$run\ro"
New-Item -ItemType Directory "$ro\root\ml\models","$ro\root\services" | Out-Null
Copy-Item $src "$ro\root\ml\models\unified_mental_health.joblib"
Copy-Item 'E:\SM\Working\SereneMind\core\services\ai-service' "$ro\root\services\ai-service" -Recurse -Exclude '__pycache__'
Remove-Item "$ro\root\services\ai-service\tests" -Recurse -Force -EA SilentlyContinue
New-Item -ItemType Directory "$run\relayro" | Out-Null; Copy-Item 'E:\SM\Working\SereneMind\tools\model_verify\docker_app\relay.py' "$run\relayro\"
docker network create --internal --driver bridge $net 2>&1 | % {"$_"}
$common=@('--user','65534:65534','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges','--ipc','none','--tmpfs','/tmp:rw,noexec,nosuid,size=64m','-v',"${ro}:/ro:ro")
docker run -d --name sm-ai-svc --network $net --memory 1g --memory-swap 1g --cpus 1 --pids-limit 64 @common $img python -I -B -m uvicorn --app-dir /ro/root/services/ai-service main:app --host 0.0.0.0 --port 8000 2>&1 | % {"$_"}
docker create --name sm-ai-relay --network bridge -p 127.0.0.1:8000:8000 --memory 128m --memory-swap 128m --cpus 0.5 --pids-limit 32 --user 65534:65534 --read-only --cap-drop ALL --security-opt no-new-privileges --ipc none --tmpfs /tmp:rw,noexec,nosuid,size=16m -v "${run}\relayro:/ro:ro" $img python -I -B /ro/relay.py 2>&1 | % {"$_"}
docker network connect $net sm-ai-relay 2>&1 | % {"$_"}
docker start sm-ai-relay 2>&1 | % {"$_"}
"staged: $run"
