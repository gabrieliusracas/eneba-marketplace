$project = "eneba-marketplace-e2e-$([guid]::NewGuid().ToString('N'))"
$compose = Join-Path $PSScriptRoot '../compose.e2e.yaml'
$frontend = Join-Path $PSScriptRoot '../frontend'
$result = 1
$npm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }

try {
    docker compose -f $compose -p $project up --detach --build --wait --wait-timeout 90
    if ($LASTEXITCODE -eq 0) {
        Push-Location $frontend
        $previousReady = $env:MARKETPLACE_E2E_READY
        try {
            $env:MARKETPLACE_E2E_READY = '1'
            & $npm run test:e2e -- @args
            $result = $LASTEXITCODE
        } finally {
            $env:MARKETPLACE_E2E_READY = $previousReady
            Pop-Location
        }
    } else {
        docker compose -f $compose -p $project logs
    }
} finally {
    docker compose -f $compose -p $project down --volumes --rmi local
    if ($result -eq 0) {
        $result = $LASTEXITCODE
    }
}

exit $result
