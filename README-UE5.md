# Lance Spearman — UE 5.4 Windows foundation

Status: source foundation only. See [v0.2.0 combat and mobility](Docs/COMBAT_MOBILITY_V0.2.0.md) for controls, free rule checks and the pending Windows test gate. No Unreal compilation, cooking or Windows gameplay validation has been performed here. The browser prototype in chapter1/ is separate.

## Windows validation for v0.2.0

From a clean checkout of the combat PR, or its freshly extracted source ZIP, run
`Build-and-Test.cmd` on a Windows development machine with the prerequisites
below. Use a short, writable local path. The launcher looks for an existing UE 5.4
installation. For a custom location, set `UE54_ROOT` to the engine root. It never
requests a rented worker, installs software or publishes the game. It uses the
machine's existing PowerShell policy. The ZIP path compares the project file,
source and configuration with the included manifest to catch accidental changes.
The Git path requires a clean checkout and records the commit instead.

After a successful editor build, game build and cook, the launcher requests
a windowed game session and opens the physical control checklist. Find the
package, validation.log, game.log and Playtest.txt under
`%LOCALAPPDATA%\LanceSpearman\Tests\<timestamp>`. A launch request alone
does not establish that the game works. Test in PIE separately.

### What the free Windows checks cover

The draft branch runs the portable combat rules and source binding checks on
a standard public Windows runner. The standalone replay dispatches configured
bindings into the actual C++ character, guard and objective handlers with mock
engine services. Its mocked sweeps return selected results. It checks the sweep
arguments, guard damage and state transitions, without measuring real physics,
rendering or hardware response. Mock headers exist only in temporary test
staging, outside the Unreal project. The native build step requires preinstalled
UE 5.4. A skipped step supplies no native result.

## Structure
Open the repository-root LanceSpearman.uproject (EngineAssociation 5.4).
Config/ contains map, legacy input and packaging settings. Source/LanceSpearman/
contains the runtime module, Build.cs, game/editor Target.cs rules and native actors.
The targets name the same LanceSpearman module as the descriptor. No project Content
map or production art is required for this blockout: /Engine/Maps/Entry is the
startup map; the game mode creates geometry, a player start, light, guards and contact.
DefaultGame.ini explicitly cooks Entry and the dynamically loaded BasicShapes.

## Windows prerequisites
Install UE **5.4.x** (including Windows platform support), Visual Studio 2022 with
Game development with C++, MSVC v143 x64/x86 **14.38 (VS 17.8)** and Windows SDK
**10.0.22621.0**. Install the older toolset alongside newer VS versions if needed.
Use a DX12-capable Windows development PC.
Epic setup reference: https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-visual-studio-development-environment-for-cplusplus-projects-in-unreal-engine?application_version=5.4

Run `Scripts/Validate-Windows.ps1 -Output C:\\Builds\\Lance-Test-01` on a UE5.4 Windows workstation to build and archive in a new directory with a transcript. Then launch the archived executable and perform the checks below.

## Clean checkout and build
In PowerShell, from the repository root on branch ue5-v0.2.0-combat-mobility.
Check that Tests/CombatRulesTest.cpp exists before building. The PR #2 foundation lacks these combat changes.
Close Unreal Editor first (avoid Live Coding). A fresh checkout needs no generated
files. For a previously built checkout, remove only project Binaries/, Intermediate/,
Saved/ and .vs/ if a clean rebuild is needed; Saved/ includes local logs/settings.
Do not remove Source/ or Config/.

```powershell
$ErrorActionPreference = 'Stop'
$UE = 'C:\Program Files\Epic Games\UE_5.4'
$Project = (Resolve-Path '.\LanceSpearman.uproject').Path
& "$UE\Engine\Build\BatchFiles\Build.bat" -projectfiles "-project=$Project" -game -rocket -progress
if ($LASTEXITCODE -ne 0) { throw 'Project generation failed' }
& "$UE\Engine\Build\BatchFiles\Build.bat" LanceSpearmanEditor Win64 Development "-Project=$Project" -WaitMutex -NoHotReloadFromIDE
if ($LASTEXITCODE -ne 0) { throw 'Editor build failed' }
& "$UE\Engine\Build\BatchFiles\Build.bat" LanceSpearman Win64 Development "-Project=$Project" -WaitMutex
if ($LASTEXITCODE -ne 0) { throw 'Game build failed' }
& "$UE\Engine\Binaries\Win64\UnrealEditor.exe" $Project -log
```

Select Play > Spawn Player At > Default Player Start, then Play.
Use a Development build: objective/guard feedback currently uses on-screen debug
messages, not a Shipping-ready HUD.

## Cook and package
Run after the build passes, from the same PowerShell session. Archive outside the
checkout; use an empty output folder for each validation run.

```powershell
$Archive = Join-Path (Split-Path $Project -Parent) '..\LanceSpearman-Windows-Test'
& "$UE\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$Project" -noP4 -platform=Win64 -clientconfig=Development -build -cook -map=/Engine/Maps/Entry -stage -pak -archive "-archivedirectory=$Archive" -prereqs -utf8output
if ($LASTEXITCODE -ne 0) { throw 'Build/cook/package failed; inspect UAT log' }
```

Launch the archived Windows/LanceSpearman.exe with -log, independently of the editor.
Do not count PIE success as packaged-game success. Check the cook log for missing
Entry, Cube, Cylinder or Sphere packages. Fix errors before calling the build passed.

## Manual smoke test (PIE AND packaged Development)
- Start at approximately (-1700,-450,130), stand on the floor, and see lit stalls.
  No falling through the map, overlapping start, or missing-mesh warnings.
- WASD/mouse: move and look; Shift: sprint then release to walk; Space: jump/land.
- Gamepad: left/right sticks, left shoulder sprint, bottom face button jump,
  left face button interact. Check camera usability and dead zones.
- Contact is a default sphere near (-1000,300,140), **not a gold material**.
  Outside 240 cm, E must do nothing. Defeat both guards, approach and press E: pickup text appears
  and the marker moves to extraction at (1200,-550,140). Confirm E at the old contact cannot finish the mission. Reach extraction and interact: the completion message appears and the marker disappears.
- Guards patrol and show alert text in range/line of sight; cover blocks detection.
- Stop/restart PIE, then close/relaunch the package: the contact must reset.
- Record collisions, camera clipping, dark areas and input failures.

For each run record commit SHA (git rev-parse HEAD), UE patch version, VS/MSVC/SDK,
Windows version, GPU/driver, build and UAT exit codes, and each result above.
Keep Saved/Logs and AutomationTool logs (the UAT console prints their location).
Do not commit generated files. Mark unrun steps NOT RUN; attach logs for failures.

- In both editor and packaged play, check the silhouette from behind and from the side. Walk, sprint, jump and stop. Opposite arms and legs should swing together on the ground, with the swing easing down at rest or airborne.

### Restart and boundary checks (pending Windows playtest)
- Press R, or controller Menu, after pickup and again after extraction. Each reload should return Lance to the start with the contact available and guards at their initial patrol positions.
- Walk and sprint against all four perimeter walls and the corners. Check that the player stays on the floor and the camera recovers when moving away.

### Guard checks (pending Windows playtest)
- Guards now have an unscaled 24 cm radius, 90 cm half-height blocking capsule, separate from their visual mesh. Walk and sprint into guards from the front, side and rear; Lance must not pass through them. Repeat while guards are moving and after restart.
- Stand in a guard's patrol route. Its pawn-channel sweep should reverse before entering Lance's capsule. Check two guards meeting as well as stalls and boundary walls; verify no overlap, jitter or penetration at low frame rates.
- Confirm patrols reverse at route ends and before stalls or perimeter walls. They should face their travel direction.
- Approach behind a guard within detection range. Confirm there is no alert until entering its forward 120-degree view cone.
- Approach in front within 420 cm, then repeat with a stall blocking sight. Only the unobstructed approach should alert.
- Repeat after R restart and with a low frame rate. Check for obstacle penetration or repeated turning when trapped.
- The current patrol reverses when blocked. Routing around an obstacle requires the planned navigation implementation.

### Interaction obstruction checks (pending Windows playtest)
- Approach the contact from an open side within 240 cm. Check that the interact prompt appears and pickup succeeds.
- Place a blocking cube between Lance and the marker, while both remain within 240 cm. The HUD should request moving around the obstacle and E should leave the objective unchanged.
- Repeat at extraction, then remove the obstruction and confirm completion succeeds.
- Confirm the marker ignores its own visibility trace and completed objectives cannot be activated again.

### Objective HUD checks (pending Windows playtest)
- Wait at least 30 seconds at spawn. The objective and restart controls should stay visible.
- Move toward the contact. Distance should decrease and switch to an interact prompt inside 240 cm.
- Collect the package. The HUD should immediately switch to extraction and its new distance.
- Extract. Completion should remain visible after debug text expires, with the marker hidden.
- Press R. Confirm the HUD returns to finding the contact.
- Test the panel at 1280x720 and 1920x1080.

### Controller and active-map restart checks (pending Windows playtest)
- Hold the right stick fully right for two seconds at 30, 60 and 120 FPS. Compare camera rotation with the same PlayerController input scaling. The angle should be consistent across frame rates.
- Repeat with vertical look, half-stick movement and mouse movement. Mouse axes retain their direct input mapping.
- Test R and controller Menu in Entry, then in an authored mission map with a unique visible landmark. Each restart should reload that same map.
- Repeat in PIE and standalone packaged Development. Package any added mission map before testing it.

### Pause/resume checks (pending Windows playtest)
- Press P or controller View. Confirm the pause overlay appears and player movement, guards and mission interaction stop.
- Press the same control to resume. Confirm the current pickup/extraction state is preserved.
- Pause while holding sprint or jump, release it during pause, then resume. Confirm walk speed and jumping return to normal.
- Press R or controller Menu while paused. Confirm the same map reloads unpaused, with a fresh contact objective.
- In standalone, Escape also toggles pause. Use P in PIE because the editor may reserve Escape to end the play session.
- Check the expanded objective panel at 1280x720 and 1920x1080.

## Remaining release blockers
Lance uses a jointed basic-shape stand-in. A production skeletal character and locomotion clips are still required. Guards are primitive,
stand-ins with obstacle-reversing patrols and a forward view cone; navigation-mesh routing remains pending; the contact is a sphere. No dedicated authored map,
crowds, dialogue,
checkpoint system or production audio exists. Licensed art and performance/crash/
controller/accessibility QA are outstanding. There are no Unreal automation tests
or verified Windows gameplay results yet. A successful clean Windows build, cook and both smoke runs are
still required before claiming this foundation playable.
