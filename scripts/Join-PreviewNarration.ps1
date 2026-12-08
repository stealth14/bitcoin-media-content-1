[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$NarrationDirectory,
    [string]$OutputName = 'sv-001-audio-first.wav',
    [string]$Ffmpeg = 'ffmpeg'
)

$ErrorActionPreference = 'Stop'
$metadata = Join-Path (Split-Path $PSScriptRoot -Parent) 'src/narration.json'
$scenes = @(Get-Content -LiteralPath $metadata -Raw -Encoding utf8 | ConvertFrom-Json)
$inputs = @()
$filters = @()
$labels = @()
$fps = 60

for ($index = 0; $index -lt $scenes.Count; $index++) {
    $scene = $scenes[$index]
    $path = Join-Path $NarrationDirectory $scene.file
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Missing narration file: $path"
    }
    $inputs += @('-i', $path)
    $samples = [int]([Math]::Ceiling($scene.duration * $fps) * (24000 / $fps))
    $label = "[scene$index]"
    $filters += "[$($index):a]aformat=sample_fmts=s16:sample_rates=24000:channel_layouts=mono,apad=whole_len=$samples,atrim=end_sample=$samples$label"
    $labels += $label
}

$filters += ($labels -join '') + "concat=n=$($scenes.Count):v=0:a=1[out]"
$staged = Join-Path $NarrationDirectory ("preview-" + [guid]::NewGuid() + ".wav")
try {
    & $Ffmpeg -v error @inputs -filter_complex ($filters -join ';') -map '[out]' -c:a pcm_s16le $staged
    if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed to assemble the preview: $LASTEXITCODE" }
    Move-Item -LiteralPath $staged -Destination (Join-Path $NarrationDirectory $OutputName) -Force
} finally {
    if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged }
}
