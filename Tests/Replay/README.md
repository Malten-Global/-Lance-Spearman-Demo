# Replay the input handlers offline

This test runs the project's C++ callbacks against a small simulated world. It reads the input
mappings from the checkout. It does not require Unreal Engine. Python 3.8+ stages the test and
the original source files outside the checkout. Only compile the staged copy of Replay.cpp.
Use a fresh output path each time.

## Windows developer command prompt

From the checkout root using a Visual Studio C++ developer prompt, run

```bat
set "OUT=%TEMP%\LanceReplay-%RANDOM%-%RANDOM%"
python -B Tests\Replay\prepare.py "%OUT%" && pushd "%OUT%" && cl /nologo /std:c++17 /EHsc /W3 /utf-8 /Ifake Replay.cpp /Fe:Replay.exe && Replay.exe
```

Use `popd` to return from the output directory. MSVC is an intended target. Verify it on Windows.

## GCC on Linux

```sh
set -e
out="$(mktemp -d)/replay"
python3 -B Tests/Replay/prepare.py "$out"
cd "$out"
c++ -std=c++17 -Ifake -Wall -Wextra -Werror -pedantic Replay.cpp -o Replay
./Replay
```

## Reading the results

Expect 23 scenarios and 151 checks across 29 key mappings, 12 press or release bindings and
six axis bindings. A failing scenario prints its name and first failed check. The executable
returns a nonzero exit code on failure.

The test dispatches synthetic key events to the callbacks registered by the character.
It checks requests for punch and kick poses, aim, sweep geometry, guard and player damage,
movement, pause, map restart, package collection and extraction. Each combat test uses one
guard. The fixture supplies a guard, wall or miss for each collision request and a boolean
for line of sight.

Mouse capture, actual trigger events, device input, joint rendering, physical hit detection,
player movement, real frame timing and map loading still require the Unreal editor and a
packaged Windows playtest. No Unreal SDK headers or libraries are used in this replay.
