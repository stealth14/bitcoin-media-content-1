param([Parameter(Mandatory)][string]$RenderProject)
$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot -Parent
$RenderProject = [IO.Path]::GetFullPath($RenderProject)
foreach ($root in @((Split-Path $project -Parent), $env:OneDrive, $env:OneDriveConsumer, $env:OneDriveCommercial)) {
    if ($root -and $RenderProject.StartsWith($root.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Write narration to a local worktree outside OneDrive.'
    }
}
$media = Join-Path $RenderProject 'public/narration'
New-Item -ItemType Directory -Path $media -Force | Out-Null
$guide = Get-Content (Join-Path $project 'guidelines/guide.md') -Raw -Encoding utf8
if ($guide -match '\[\s*pause\b') { throw 'Use scripts/generate_narration.py for scripted pauses.' }
$sections = [regex]::Split($guide, '(?m)^## THE (?:HOOK|PROBLEM|SOLUTION)\s*$')
$token = New-Object -ComObject SAPI.SpObjectToken
$token.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech\Voices\Tokens\TTS_MS_ES-MX_SABINA_11.0')

function Write-Speech([string]$text, [string]$file) {
    $voice = New-Object -ComObject SAPI.SpVoice
    $voice.Voice = $token
    $voice.Rate = 0
    $stream = New-Object -ComObject SAPI.SpFileStream
    $stream.Open($file, 3)
    try {
        $voice.AudioOutputStream = $stream
        $null = $voice.Speak($text, 16)
    } finally {
        $stream.Close()
    }
}

function Read-Wave([string]$file, [switch]$Lead) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $rate = [BitConverter]::ToInt32($bytes, 28)
    $align = [BitConverter]::ToInt16($bytes, 32)
    $offset = 12
    while ([Text.Encoding]::ASCII.GetString($bytes, $offset, 4) -ne 'data') {
        $size = [BitConverter]::ToInt32($bytes, $offset + 4)
        $offset += 8 + $size + ($size % 2)
    }
    $length = [BitConverter]::ToInt32($bytes, $offset + 4)
    if ($Lead) {
        $silence = [int]([math]::Floor($rate / (2 * $align)) * $align)
        $result = [byte[]]::new($bytes.Length + $silence)
        [Array]::Copy($bytes, $result, $offset + 8)
        [Array]::Copy($bytes, $offset + 8, $result, $offset + 8 + $silence, $bytes.Length - $offset - 8)
        [BitConverter]::GetBytes([int]($result.Length - 8)).CopyTo($result, 4)
        [BitConverter]::GetBytes([int]($length + $silence)).CopyTo($result, $offset + 4)
        [IO.File]::WriteAllBytes($file, $result)
        $length += $silence
    }
    return $length / $rate
}

$metadata = foreach ($index in 1..3) {
    $text = [regex]::Match($sections[$index], '(?s)\*\*Voiceover:\*\*\s*(.*?)(?:\r?\n- \*\*Main text:|\z)').Groups[1].Value.Trim()
    $file = "scene-$index.wav"
    $wave = Join-Path $media $file
    Write-Speech $text $wave
    $duration = Read-Wave $wave -Lead
    $paragraphs = @($text -split '\r?\n\s*\r?\n')
    $probe = Join-Path $media "timing-probe-$index.wav"
    $marks = @(0.5)
    if ($paragraphs.Count -gt 1) {
        $segments = @($paragraphs | ForEach-Object {
            Write-Speech $_ $probe
            Read-Wave $probe
        })
        $total = ($segments | Measure-Object -Sum).Sum
        $elapsed = 0.0
        for ($i = 1; $i -lt $segments.Count; $i++) {
            $elapsed += $segments[$i - 1]
            $marks += 0.5 + ($duration - 0.5) * $elapsed / $total
        }
    }
    if (Test-Path -LiteralPath $probe) { Remove-Item -LiteralPath $probe }
    [ordered]@{ file = $file; duration = $duration; paragraphs = $paragraphs; marks = $marks }
}
$json = ConvertTo-Json -InputObject @($metadata) -Depth 5
[IO.File]::WriteAllText((Join-Path $project 'src/narration.json'), $json + [Environment]::NewLine)
$metadata | ForEach-Object { Write-Host "$($_.file) $($_.duration) seconds" }
