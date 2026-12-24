"""Stage an isolated, non-Unreal replay from the current checkout (Python 3.8+)."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SOURCE = ROOT / "Source" / "LanceSpearman"
GAME_FILES = (
    "SpearmanCharacter.cpp", "SpearmanCharacter.h", "SpearmanCombatRules.h",
    "SpearmanGuard.cpp", "SpearmanGuard.h", "SpearmanObjective.cpp", "SpearmanObjective.h",
)
TEST_FILES = ("MockMath.hpp", "MockEngine.hpp", "Fixture.hpp", "Replay.cpp")
INCLUDE = re.compile(r'^\s*#\s*include\s*"([^"]+)"', re.MULTILINE)
MAPPING = re.compile(
    r'\+(Axis|Action)Mappings=\(\1Name="([A-Za-z0-9_]+)",'
    r'(?:Scale=(-?[0-9]+(?:\.[0-9]+)?),)?Key=([A-Za-z0-9_]+)\)'
)


def mappings(text):
    """Read the project's legacy mapping format only. Reject unknown syntax."""
    seen = set()
    for number, raw in enumerate(text.splitlines(), start=1):
        line = raw.strip()
        if line.startswith((";", "#")) or "Mappings=" not in line:
            continue
        match = MAPPING.fullmatch(line)
        if not match:
            raise ValueError(f"Unsupported mapping on line {number}: {line}")
        kind, name, scale, key = match.groups()
        if key in seen or (kind == "Axis") != (scale is not None):
            raise ValueError(f"Duplicate key or unexpected scale on line {number}: {key}")
        seen.add(key)
        scale = scale or "1.0"
        if "." not in scale:
            scale += ".0"
        axis = "true" if kind == "Axis" else "false"
        yield f'    {{"{key}", {{"{name}", {scale}f, {axis}}}}},\n'


def stage(out):
    config = ROOT / "Config" / "DefaultInput.ini"
    config_bytes = config.read_bytes()
    rows = list(mappings(config_bytes.decode("utf-8-sig")))
    if not rows:
        raise ValueError("No input mappings found")

    # Use a new directory. Never overwrite files or place mock headers in Source.
    if out == ROOT or ROOT in out.parents:
        raise ValueError("Use a new output directory outside the project")
    out.mkdir(parents=True, exist_ok=False)
    game = out / "extracted"
    game.mkdir()
    fake = out / "fake"
    fake.mkdir()
    for name in TEST_FILES:
        shutil.copyfile(HERE / name, out / name)
    for name in GAME_FILES:
        data = (SOURCE / name).read_bytes()
        (game / name).write_bytes(data)
        print(hashlib.sha256(data).hexdigest(), name)
        for include in INCLUDE.findall(data.decode("utf-8-sig")):
            if include in GAME_FILES:
                continue
            # Never use unchecked include paths as filesystem destinations.
            if not re.fullmatch(r"(?:[A-Za-z0-9_]+/)*[A-Za-z0-9_.]+\.h", include):
                raise ValueError(f"Unexpected include path: {include}")
            if (SOURCE / include).exists():
                raise ValueError(f"Add project dependency to GAME_FILES: {include}")
            path = fake / include
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("// Engine stand-in defined in MockEngine.hpp.\n", encoding="ascii")

    (out / "mappings.inc").write_text("".join(rows), encoding="ascii")
    print(hashlib.sha256(config_bytes).hexdigest(), config.name)
    print(f"Staged {len(rows)} simulated inputs in {out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new directory outside the checkout")
    try:
        stage(parser.parse_args().output.resolve())
    except (OSError, ValueError) as error:
        parser.error(str(error))
