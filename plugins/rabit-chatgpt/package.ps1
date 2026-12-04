$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$sharedPlugin = Join-Path $root 'plugins/rabit-mcp'
$outputDir = Join-Path $root 'artifacts'
$output = Join-Path $outputDir 'rabit-chatgpt-plugin.zip'
$entries = [ordered]@{
  'plugin.json' = Join-Path $PSScriptRoot 'plugin.json'
  'mcp.json' = Join-Path $PSScriptRoot 'mcp.json'
  'assets/icon.png' = Join-Path $sharedPlugin 'assets/icon.png'
  'skills/find-rabit-docs/SKILL.md' = Join-Path $sharedPlugin 'skills/find-rabit-docs/SKILL.md'
  'skills/learn-rabit-algorithm/SKILL.md' = Join-Path $sharedPlugin 'skills/learn-rabit-algorithm/SKILL.md'
}

foreach ($source in $entries.Values) {
  if (!(Test-Path -LiteralPath $source -PathType Leaf)) {
    throw "Missing package input $source"
  }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
$temporary = Join-Path $outputDir ('rabit-chatgpt-' + [guid]::NewGuid() + '.zip')
$archive = [IO.Compression.ZipFile]::Open($temporary, [IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($entry in $entries.GetEnumerator()) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $entry.Value, $entry.Key) | Out-Null
  }
} finally {
  $archive.Dispose()
}

Move-Item -LiteralPath $temporary -Destination $output -Force
Write-Output $output
