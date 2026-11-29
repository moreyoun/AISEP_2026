[CmdletBinding()]
param(
    [string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'GalaxyInspection'),
    [ValidateRange(0, 65535)]
    [int]$Port = 58540,
    [string]$BindAddress = '127.0.0.1'
)

$ErrorActionPreference = 'Stop'
$nodeCommand = (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$nodeMajor = & $nodeCommand -p 'process.versions.node.split(".")[0]'
if ($LASTEXITCODE -ne 0 -or [int]$nodeMajor -lt 24) {
    throw 'Galaxy Inspection requires Node.js 24 or newer.'
}
if (-not [System.IO.Path]::IsPathRooted($DataDirectory)) {
    throw 'DataDirectory must be an absolute path outside this application folder.'
}

$dataPath = [System.IO.Path]::GetFullPath($DataDirectory)
$packagePath = [System.IO.Path]::GetFullPath($PSScriptRoot)
$packagePrefix = $packagePath.TrimEnd([char[]]'\/') + [System.IO.Path]::DirectorySeparatorChar
if ($dataPath.Equals($packagePath, [System.StringComparison]::OrdinalIgnoreCase) -or
    $dataPath.StartsWith($packagePrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Keep the database outside this application folder, for example in LOCALAPPDATA\GalaxyInspection.'
}

$applicationPath = Join-Path $PSScriptRoot 'source\application'
& $nodeCommand (Join-Path $applicationPath 'manage.mjs') migrate --data-dir $dataPath
if ($LASTEXITCODE -ne 0) {
    throw 'Database initialization failed.'
}

Write-Host "Galaxy Inspection data: $dataPath"
if ($Port -ne 0) {
    Write-Host "Open http://${BindAddress}:$Port/ after the server is ready. Press Ctrl+C to stop."
}
& $nodeCommand (Join-Path $applicationPath 'server.mjs') --host $BindAddress --port $Port --data-dir $dataPath
if ($LASTEXITCODE -ne 0) {
    throw 'The application server stopped with an error.'
}
