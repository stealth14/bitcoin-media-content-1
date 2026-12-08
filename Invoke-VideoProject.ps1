[CmdletBinding()]
param(
    [ValidateSet('Sync','Install','Dev','Lint','Build','Render')][string]$Action = 'Sync',
    [string]$LocalRoot
)
$ErrorActionPreference = 'Stop'
$config = Get-Content (Join-Path $PSScriptRoot 'onedrive-sync.json') -Raw | ConvertFrom-Json
$Project = Split-Path $PSScriptRoot -Leaf
if ($Project -notmatch $config.projectFolderPattern) { throw "Invalid video project folder: $Project" }
if (-not $LocalRoot) { $LocalRoot = [Environment]::ExpandEnvironmentVariables($config.localRoot) }
$LocalRoot = [IO.Path]::GetFullPath($LocalRoot)
$source = $PSScriptRoot
$destination = Join-Path $LocalRoot $Project
$workspace = [IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent)).TrimEnd('\') + '\'
if ($destination.StartsWith($workspace, [StringComparison]::OrdinalIgnoreCase)) { throw 'Local development must be outside the synced workspace.' }
foreach ($cloud in @($env:OneDrive, $env:OneDriveConsumer, $env:OneDriveCommercial)) {
    if ($cloud -and [IO.Path]::IsPathRooted($cloud)) {
        $cloudPrefix = [IO.Path]::GetFullPath($cloud).TrimEnd('\') + '\'
        if ($destination.StartsWith($cloudPrefix, [StringComparison]::OrdinalIgnoreCase)) { throw 'Local development must be outside OneDrive.' }
    }
}
if (-not (Test-Path (Join-Path $source 'package.json'))) { throw "Project does not exist: $source" }
$paths = @(git -C $source -c core.quotePath=false ls-files --cached --others --exclude-standard | Sort-Object -Unique)
if ($LASTEXITCODE -ne 0) { throw 'Could not enumerate Git source files.' }
New-Item -ItemType Directory -Path $destination -Force | Out-Null
$prefix = $destination.TrimEnd('\') + '\'
$manifestPath = Join-Path $destination '.bitcoin-media-source-manifest.json'
function Resolve-LocalFile([string]$relative) {
    $full = [IO.Path]::GetFullPath((Join-Path $destination $relative))
    if (-not $full.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) { throw "Invalid relative path: $relative" }
    return $full
}
$copied = @()
foreach ($path in $paths) {
    $from = Join-Path $source $path
    if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { continue }
    $to = Resolve-LocalFile $path
    New-Item -ItemType Directory -Path (Split-Path $to -Parent) -Force | Out-Null
    if (-not (Test-Path -LiteralPath $to) -or (Get-FileHash -LiteralPath $from).Hash -ne (Get-FileHash -LiteralPath $to).Hash) {
        Copy-Item -LiteralPath $from -Destination $to -Force
    }
    $copied += $path
}
if (Test-Path -LiteralPath $manifestPath) {
    $previous = @(Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json)
    foreach ($path in $previous) {
        if ($path -and $path -notin $copied) {
            $stale = Resolve-LocalFile $path
            if (Test-Path -LiteralPath $stale -PathType Leaf) { Remove-Item -LiteralPath $stale }
        }
    }
}
ConvertTo-Json -InputObject @($copied) | Set-Content -LiteralPath $manifestPath -Encoding utf8
Write-Host "Staged $($copied.Count) source files into $destination"
# Copy referenced WAVs when present in the source preview. Local-only WAVs
# stay outside the source manifest and survive subsequent syncs.
$narrationMetadata = Join-Path $source 'src/narration.json'
if (Test-Path -LiteralPath $narrationMetadata -PathType Leaf) {
    $scenes = Get-Content -LiteralPath $narrationMetadata -Raw -Encoding utf8 | ConvertFrom-Json
    foreach ($file in @($scenes.file) + 'sv-001-audio-first.wav') {
        if ($file -notmatch '^[\w-]+\.wav$') { continue }
        $asset = "public/narration/$file"
        $from = Join-Path $source $asset
        if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { continue }
        $to = Resolve-LocalFile $asset
        New-Item -ItemType Directory -Path (Split-Path $to -Parent) -Force | Out-Null
        if (-not (Test-Path -LiteralPath $to) -or (Get-FileHash -LiteralPath $from).Hash -ne (Get-FileHash -LiteralPath $to).Hash) {
            Copy-Item -LiteralPath $from -Destination $to -Force
        }
    }
}
if ($Action -eq 'Sync') { return }
Push-Location $destination
try {
    if ($Action -eq 'Install') {
        if (Test-Path 'package-lock.json') { npm ci } else { npm install }
        if ($LASTEXITCODE -ne 0) { throw "npm installation failed ($LASTEXITCODE)." }
        Copy-Item 'package-lock.json' (Join-Path $source 'package-lock.json') -Force
    } else {
        if (-not (Test-Path 'node_modules')) { throw 'Run the launcher with -Action Install first.' }
        npm run $Action.ToLowerInvariant()
        if ($LASTEXITCODE -ne 0) { throw "npm command failed ($LASTEXITCODE)." }
    }
} finally {
    Pop-Location
}
