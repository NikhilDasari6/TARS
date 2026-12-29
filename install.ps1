$ErrorActionPreference = 'Stop'

$PluginsDir = Join-Path $env:USERPROFILE '.gemini\config\plugins'
$Dest = Join-Path $PluginsDir 'tars-theme'
$RepoZip = 'https://github.com/NikhilDasari6/TARS/archive/refs/heads/main.zip'

function Install-FromDir($Src) {
  New-Item -ItemType Directory -Force -Path $PluginsDir | Out-Null
  $TmpDest = "$Dest.tmp.$PID"
  if (Test-Path $TmpDest) { Remove-Item -Recurse -Force $TmpDest }
  New-Item -ItemType Directory -Force -Path (Join-Path $TmpDest 'assets\states'), (Join-Path $TmpDest 'themes'), (Join-Path $TmpDest 'scripts') | Out-Null

  Copy-Item (Join-Path $Src 'plugin.json') (Join-Path $TmpDest 'plugin.json')
  Copy-Item (Join-Path $Src 'hooks.json') (Join-Path $TmpDest 'hooks.json')
  Copy-Item (Join-Path $Src 'themes\*.json') (Join-Path $TmpDest 'themes')
  Copy-Item (Join-Path $Src 'scripts\set-state.sh') (Join-Path $TmpDest 'scripts\set-state.sh')
  Copy-Item (Join-Path $Src 'assets\logo.png') (Join-Path $TmpDest 'assets\logo.png')
  Copy-Item (Join-Path $Src 'assets\gargantua-blue-home.jpg') (Join-Path $TmpDest 'assets\gargantua-blue-home.jpg')
  Copy-Item (Join-Path $Src 'assets\gargantua-blue-chat.jpg') (Join-Path $TmpDest 'assets\gargantua-blue-chat.jpg')
  Copy-Item (Join-Path $Src 'assets\states\*.svg') (Join-Path $TmpDest 'assets\states')

  if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
  Move-Item $TmpDest $Dest
}

$LocalRoot = if ($PSScriptRoot) { $PSScriptRoot } else { '' }
if ($LocalRoot -and (Test-Path (Join-Path $LocalRoot 'plugin.json')) -and (Test-Path (Join-Path $LocalRoot 'themes'))) {
  Write-Host 'Installing TARS theme from local directory...'
  Install-FromDir $LocalRoot
} else {
  $TmpWork = Join-Path ([System.IO.Path]::GetTempPath()) "tars-install-$PID"
  New-Item -ItemType Directory -Force -Path $TmpWork | Out-Null
  try {
    $ZipPath = Join-Path $TmpWork 'tars.zip'
    Write-Host 'Downloading TARS theme from GitHub...'
    Invoke-WebRequest -Uri $RepoZip -OutFile $ZipPath
    Expand-Archive -Path $ZipPath -DestinationPath $TmpWork -Force
    Install-FromDir (Join-Path $TmpWork 'TARS-main')
  } finally {
    if (Test-Path $TmpWork) { Remove-Item -Recurse -Force $TmpWork }
  }
}

Write-Host ''
Write-Host "Installed TARS — Antigravity Void to: $Dest"
Write-Host 'Open Antigravity -> Settings > Appearance > Preset -> select Antigravity Void or Antigravity Void OLED.'
