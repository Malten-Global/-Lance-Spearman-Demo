# v0.2.0 — Combat and mobility upgrade
Review branch based on UE5.4 PR #2. Nairobi market, contact pickup, extraction and the existing browser demo are preserved.

| Action | Keyboard/mouse | Gamepad |
|---|---|---|
| Walk | WASD | Left stick |
| Look | Mouse | Right stick |
| Sprint | Left Shift | LB |
| Jump | Space | A |
| Punch (alternates right/left) | Left mouse | B |
| Kick | F | Y |
| Block (hold) | Right mouse | LT |
| Dodge | Left Ctrl | RB |
| Interact | E | X |
| Pause | P / Escape | View |
| Restart | R | Menu |

Combat uses camera-yaw aiming, single obstruction-aware hit sweeps, cooldowns, and a simple prototype pose for each move. The guard has a short visible windup, a close-range line-of-sight attack, hit stagger and defeat state. Punch deals one guard hit point, kick two; Lance has 100 health and takes 15 damage per unblocked strike, four from a frontal blocked strike, zero during a short dodge window. A defeated Lance cannot attack, move or collect the package; restart remains available. Dodge uses character movement and is not a teleport.

## Free engine-independent test
From the repository root with a C++ compiler:
```sh
c++ -std=c++17 -Wall -Wextra -Werror Tests/CombatRulesTest.cpp -o /tmp/lance-combat-test
/tmp/lance-combat-test
```
This tests timing, combo reset, block direction, damage, dodge cooldown, defeat and reset; it does NOT compile Unreal code.

## Windows validation gate (NOT RUN until workstation available)
Run Scripts/Validate-Windows.ps1 on a clean checkout with UE 5.4 and VS2022; see README-UE5.md.
- PIE and packaged executable: verify each binding above, including keyboard/mouse focus and controller analog trigger.
- Start stationary, turn camera, punch/kick toward a guard. Check a wall blocks the hit; no repeated hit while on cooldown.
- Confirm alternating limb poses, kick hits, guard windup, reaction and defeat, frontal/rear block damage and no damage during dodge.
- Attempt dodge into a wall and corner, hold sprint/block, pause while holding actions, release during pause, resume and verify recovery.
- Take enough hits to lose all health; movement and interaction stop. Restart with R/Menu and check health, guards and objective reset.
- Defeat both guards, collect package with E/X, and extract. Repeat after restart; no mission progress should be possible when defeated.
- Test 30/60/120 FPS, mouse capture on initial click, and controller reconnect.
- Capture commit, build/cook logs, hardware, per-test results and unresolved defects.

## Deferred
Actual skeletal montage/animation assets, guard navigation and advanced AI, drivable Peugeot/motorbike and Chaos Vehicles setup (authored meshes, wheels, collision, possession/camera, enter/exit and physics QA). Do not advertise these as implemented. No native compilation, cook or gameplay certification implied.
