"""Audit Lance's legacy controls in source. This does not launch UE or send input."""
from collections import Counter
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Source" / "LanceSpearman"
ACTIONS = {
    # name, desktop and pad keys, press and release handlers
    "Punch": ("LeftMouseButton Gamepad_FaceButton_Right", "Punch", None),
    "Kick": ("F Gamepad_FaceButton_Top", "Kick", None),
    "Block": ("RightMouseButton Gamepad_LeftTrigger", "StartBlock", "StopBlock"),
    "Dodge": ("LeftControl Gamepad_RightShoulder", "Dodge", None),
    "Sprint": ("LeftShift Gamepad_LeftShoulder", "StartSprint", "StopSprint"),
    "Jump": ("SpaceBar Gamepad_FaceButton_Bottom", "TryJump", "StopJumping"),
    "Interact": ("E Gamepad_FaceButton_Left", "Interact", None),
    "RestartMission": ("R Gamepad_Special_Right", "RestartMission", None),
    "PauseMission": ("P Escape Gamepad_Special_Left", "TogglePause", None)
}
AXES = {
    "MoveForward": ({"W": 1, "S": -1, "Gamepad_LeftY": 1}, "MoveForward"),
    "MoveRight": ({"D": 1, "A": -1, "Gamepad_LeftX": 1}, "MoveRight"),
    "Turn": ({"MouseX": 1}, "AddControllerYawInput"),
    "LookUp": ({"MouseY": -1}, "AddControllerPitchInput"),
    "TurnRate": ({"Gamepad_RightX": 1}, "TurnAtRate"),
    "LookUpRate": ({"Gamepad_RightY": -1}, "LookUpAtRate"),
}


def validate(config, character):
    failures = []

    def compare(label, found, expected):
        if found != expected:
            failures.append(f"{label} got {found!r}, expected {expected!r}")

    rows = [s.strip() for s in config.splitlines() if s.strip().startswith('+')]
    expected_actions = Counter((n, k) for n, (keys, _, _) in ACTIONS.items() for k in keys.split())
    expected_axes = Counter((n, k, v) for n, (keys, _) in AXES.items() for k, v in keys.items())
    found_actions, found_axes = Counter(), Counter()
    for row in rows:
        match = re.fullmatch(r'\+ActionMappings=\(ActionName="(\w+)",Key=(\w+)\)', row)
        if match:
            found_actions[match.groups()] += 1
            continue
        match = re.fullmatch(r'\+AxisMappings=\(AxisName="(\w+)",Scale=(-?[.\d]+),Key=(\w+)\)', row)
        if match:
            n, scale, k = match.groups()
            found_axes[(n, k, float(scale))] += 1
        elif row.startswith(('+AxisMappings', '+ActionMappings')):
            failures.append(f"unexpected input record {row}")
    for label, found, expected in (("actions", found_actions, expected_actions), ("axes", found_axes, expected_axes)):
        compare(label + " missing", expected - found, Counter())
        compare(label + " extra", found - expected, Counter())

    # Inspect only the input setup body, ignoring comments and insignificant spaces.
    code = re.sub(r'//[^\n]*|/\*.*?\*/', '', character, flags=re.S)
    code = re.sub(r'\s+', '', code)
    setup = code.partition('::SetupPlayerInputComponent(UInputComponent*Input){')[2].partition('}')[0]
    calls = Counter(re.findall(r'Input->Bind(Action|Axis)\("([^"]+)",(IE_\w+,)?this,&\w+::(\w+)\)(\.bExecuteWhenPaused=true)?;', setup))
    wanted = Counter()
    for n, (_, press, release) in ACTIONS.items():
        paused = '.bExecuteWhenPaused=true' if n in ('RestartMission', 'PauseMission') else ''
        wanted['Action', n, 'IE_Pressed,', press, paused] += 1
        if release:
            wanted['Action', n, 'IE_Released,', release, '.bExecuteWhenPaused=true'] += 1
    for n, (_, handler) in AXES.items():
        wanted['Axis', n, '', handler, ''] += 1
    compare("missing handlers", wanted - calls, Counter())
    compare("unexpected handlers", calls - wanted, Counter())
    compare("handler count", setup.count('Input->Bind'), sum(wanted.values()))
    for pattern in ('bCaptureMouseOnLaunch=True', 'DefaultViewportMouseCaptureMode=CapturePermanently_IncludingInitialMouseDown'):
        compare(pattern, config.splitlines().count(pattern), 1)
    for pattern in ('::Punch(){Strike(false);}', '::Kick(){Strike(true);}', 'Guard->ReceiveStrike(bKick?2:1);'):
        compare(pattern, code.count(pattern), 1)
    return failures


if __name__ == "__main__":
    problems = validate((ROOT / "Config/DefaultInput.ini").read_text(encoding="utf-8"),
                        (SOURCE / "SpearmanCharacter.cpp").read_text(encoding="utf-8"))
    if problems:
        print(*problems, sep="\n", file=sys.stderr)
        sys.exit(1)
    for action, (keys, press, release) in ACTIONS.items():
        print(f"PASS {action:15} {keys:42} {press} {release or ''}")
    for axis, (scale, handler) in AXES.items():
        print(f"PASS {axis:15} {str(scale):42} {handler}")
    print("Source checks passed for 9 actions and 6 axes. Gameplay and device response remain untested.")
