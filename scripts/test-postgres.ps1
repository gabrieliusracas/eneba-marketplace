$project = "eneba-marketplace-test-$([guid]::NewGuid().ToString('N'))"
$compose = Join-Path $PSScriptRoot '../compose.test.yaml'
$result = 1

try {
    docker compose -f $compose -p $project run --build --rm tests @args
    $result = $LASTEXITCODE
} finally {
    docker compose -f $compose -p $project down
    if ($result -eq 0) {
        $result = $LASTEXITCODE
    }
}

exit $result
