param([string]$BaseUrl='http://localhost:8080')
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..\..')
foreach($path in @('/gateway-health','/health','/ready','/')){
 $response=Invoke-WebRequest -UseBasicParsing -Uri ($BaseUrl+$path) -TimeoutSec 15
 if($response.StatusCode -ne 200){throw "Unexpected response: $path"}
 Write-Host "$path : 200" -ForegroundColor Green
}
& docker compose --env-file .env.phase2 exec -T redis redis-cli ping
if($LASTEXITCODE -ne 0){throw 'Redis check failed'}
& docker compose --env-file .env.phase2 exec -T worker node -e "fetch('http://127.0.0.1:8016/ready').then(r=>{console.log(r.status);process.exit(r.ok?0:1)}).catch(()=>process.exit(1))"
if($LASTEXITCODE -ne 0){throw 'Worker check failed'}
& docker compose --env-file .env.phase2 exec -T processing python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8015/ready').read().decode())"
if($LASTEXITCODE -ne 0){throw 'Processing check failed'}
Write-Host 'Container smoke checks passed.' -ForegroundColor Green
