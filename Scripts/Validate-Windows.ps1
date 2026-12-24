[CmdletBinding()]
param(
  [string]$Engine,
  [string]$Output,
  [switch]$Play,
  [switch]$CheckSourceOnly
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Win64 validation requires Windows.' }
$RepoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$Project = Join-Path $RepoRoot 'LanceSpearman.uproject'
$FileList = @(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'NativeInputs.sha256'))
$Identity = 'v0.2.0 source ZIP verified against the native input manifest'
if (Test-Path -LiteralPath (Join-Path $RepoRoot '.git')) {
  $Commit = git -C $RepoRoot rev-parse HEAD
  if ($LASTEXITCODE) { throw 'Could not identify checkout.' }
  $Dirty = git -C $RepoRoot status --porcelain
  if ($LASTEXITCODE) { throw 'Could not check the Git working tree.' }
  if ($Dirty) { throw 'Use a clean checkout so the commit identifies the build.' }
  $Identity = "Git $Commit"
} else {
  # A GitHub archive has no .git directory. Verify native source and config before use.
  $Actual = @('LanceSpearman.uproject')
  foreach ($Folder in 'Source','Config') {
    $Actual += @(Get-ChildItem -LiteralPath (Join-Path $RepoRoot $Folder) -File -Recurse -Force |
        ForEach-Object { $_.FullName.Substring($RepoRoot.Length + 1).Replace('\','/') })
  }
  $Expected = @()
  $Hasher = [Security.Cryptography.SHA256]::Create()
  try {
    foreach ($Line in $FileList) {
      if ($Line -notmatch '^([a-f0-9]{64})  (.+)$') { throw 'Invalid source manifest.' }
      $Hash = $Matches[1]
      $Name = $Matches[2]
      if ($Actual -cnotcontains $Name) { throw "Source input absent: $Name" }
      $Expected += $Name
      $Contents = [IO.File]::ReadAllText((Join-Path $RepoRoot $Name)).Replace("`r`n","`n")
      $Bytes = [Text.Encoding]::UTF8.GetBytes($Contents)
      $Found = [BitConverter]::ToString($Hasher.ComputeHash($Bytes)).Replace('-','')
      if ($Found -ne $Hash) { throw "Source input differs: $Name" }
    }
  } finally { $Hasher.Dispose() }
  if (Compare-Object -ReferenceObject $Expected -DifferenceObject $Actual -CaseSensitive) {
    throw 'Unexpected files in the source ZIP. Use a fresh PR #5 archive.'
  }
}
Write-Host "Source checked. $Identity"
if ($CheckSourceOnly) { Write-Host 'Source only. No build attempted.'; return }
$Engine = & (Join-Path $PSScriptRoot 'Find-UE54.ps1') -Engine $Engine
if (!$Engine) {
  throw 'No complete UE 5.4 Windows installation found. For a custom location use -Engine or set UE54_ROOT.'
}
$Version = Get-Content -Raw -LiteralPath (Join-Path $Engine 'Engine/Build/Build.version') | ConvertFrom-Json
if (!$Output) {
  $Output = Join-Path $env:LOCALAPPDATA ('LanceSpearman\Tests\' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
}
$OutputPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$RepoPrefix = $RepoRoot.TrimEnd([char[]]"\/") + [IO.Path]::DirectorySeparatorChar
if ($OutputPath.Equals($RepoRoot, [StringComparison]::OrdinalIgnoreCase) -or
    $OutputPath.StartsWith($RepoPrefix, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Choose an output directory outside the repository.'
}
if (Test-Path -LiteralPath $OutputPath) { throw 'Choose a new output directory for this run.' }
$Dir = (New-Item -ItemType Directory -Path $OutputPath).FullName
Write-Host "Local output directory: $Dir"
$Exe = Join-Path $Dir 'Windows/LanceSpearman.exe'
Start-Transcript -Path (Join-Path $Dir 'validation.log')
try {
  Write-Host $Identity
  Write-Host "Engine: $($Version.MajorVersion).$($Version.MinorVersion).$($Version.PatchVersion)"
  Write-Host "Windows: $([Environment]::OSVersion.VersionString)"
  $Build = Join-Path $Engine 'Engine/Build/BatchFiles/Build.bat'
  foreach ($Target in 'LanceSpearmanEditor','LanceSpearman') {
    & $Build $Target Win64 Development "-Project=$Project" -WaitMutex -NoHotReloadFromIDE
    if ($LASTEXITCODE) { throw "Failed to build $Target" }
  }
  & (Join-Path $Engine 'Engine/Build/BatchFiles/RunUAT.bat') BuildCookRun "-project=$Project" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -archive "-archivedirectory=$Dir" -prereqs -utf8output
  if ($LASTEXITCODE) { throw 'Package failed.' }
  if (!(Test-Path -LiteralPath $Exe -PathType Leaf)) { throw 'Archived executable missing.' }
  Write-Host 'Package present. Controls in gameplay still require verification.'
  $Sheet = Join-Path $Dir 'Playtest.txt'
  Copy-Item -LiteralPath (Join-Path $RepoRoot 'Tests/Playtest.txt') -Destination $Sheet
  Add-Content -LiteralPath $Sheet -Value "`r`n$Identity`r`nUE $($Version.MajorVersion).$($Version.MinorVersion).$($Version.PatchVersion)"
} finally { Stop-Transcript }
if ($Play) {
  Start-Process -FilePath 'notepad.exe' -ArgumentList ('"' + $Sheet + '"')
  $Log = Join-Path $Dir 'game.log'
  Start-Process -FilePath $Exe -WorkingDirectory (Split-Path $Exe) -ArgumentList ('-windowed -ResX=1280 -ResY=720 -ABSLOG="' + $Log + '"')
  Write-Host 'Launch requested. Record only observed results in Playtest.txt.'
}
