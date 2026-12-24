# Locate an existing UE 5.4 Windows installation. No installs or configuration changes.
[CmdletBinding()]
param([string]$Engine)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Win64 validation requires Windows.' }
if ($Engine) {
    $Candidates = @($Engine)
} else {
    $Candidates = @(
        $env:UE54_ROOT
        (Join-Path $env:ProgramFiles 'Epic Games\UE_5.4')
        (Get-ItemProperty -Path 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.4' -ErrorAction SilentlyContinue).InstalledDirectory
    )
    $Launcher = Join-Path $env:ProgramData 'Epic\UnrealEngineLauncher\LauncherInstalled.dat'
    if (Test-Path -LiteralPath $Launcher) {
        try {
            $Apps = (Get-Content -Raw -LiteralPath $Launcher | ConvertFrom-Json).InstallationList
            $Candidates += @($Apps | Where-Object { $_.AppName -eq 'UE_5.4' } | ForEach-Object { $_.InstallLocation })
        } catch { Write-Warning 'Could not read the Epic Launcher install list.' }
    }
    $Builds = Get-Item -LiteralPath 'HKCU:\SOFTWARE\Epic Games\Unreal Engine\Builds' -ErrorAction SilentlyContinue
    if ($Builds) {
        $Candidates += @($Builds.GetValueNames() | ForEach-Object { $Builds.GetValue($_) })
    }
    foreach ($Editor in @(Get-Command UnrealEditor.exe -CommandType Application -All -ErrorAction SilentlyContinue)) {
        $Candidates += [IO.Path]::GetFullPath((Join-Path $Editor.Source '..\..\..\..'))
    }
    foreach ($Drive in [IO.DriveInfo]::GetDrives()) {
        if ($Drive.DriveType -ne 'Fixed' -or !$Drive.IsReady) { continue }
        foreach ($Dir in 'UE_5.4','Epic Games\UE_5.4','Program Files\Epic Games\UE_5.4','Unreal Engine\UE_5.4') {
            $Candidates += Join-Path $Drive.RootDirectory.FullName $Dir
        }
    }
}
foreach ($Root in @($Candidates | Where-Object { $_ -and [IO.Path]::IsPathRooted($_) } | Select-Object -Unique)) {
    $VersionFile = Join-Path $Root 'Engine\Build\Build.version'
    if (!(Test-Path -LiteralPath $VersionFile -PathType Leaf)) { continue }
    try { $V = Get-Content -Raw -LiteralPath $VersionFile | ConvertFrom-Json }
    catch { continue }
    if ($V.MajorVersion -ne 5 -or $V.MinorVersion -ne 4) { continue }
    $Ready = $true
    foreach ($Required in 'Engine\Binaries\Win64\UnrealEditor.exe','Engine\Build\BatchFiles\Build.bat','Engine\Build\BatchFiles\RunUAT.bat') {
        if (!(Test-Path -LiteralPath (Join-Path $Root $Required) -PathType Leaf)) { $Ready = $false }
    }
    if ($Ready) { return (Resolve-Path -LiteralPath $Root).Path }
}
