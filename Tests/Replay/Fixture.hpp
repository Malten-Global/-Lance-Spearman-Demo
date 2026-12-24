#pragma once

#include <iostream>
#include <set>
#include <stdexcept>

namespace replay {
struct MapItem {
    std::string name;
    float scale;
    bool axis;
};
const std::map<std::string, MapItem> keys = {
#include "mappings.inc"
};
std::set<std::string> visited, axes;
std::set<std::pair<std::string, int>> actions;
int checks = 0, tests = 0, failed = 0;

void check(bool ok, const char* expr, const char* file, int line) {
    ++checks;
    if (!ok) {
        throw std::runtime_error(std::string(file) + ":" + std::to_string(line) + ": " + expr);
    }
}
#define CHECK(x) check((x), #x, __FILE__, __LINE__)

bool closeTo(float a, float b) { return std::abs(a - b) < .001f; }
bool vec(FVector a, FVector b) { return FVector::Dist(a, b) < .001f; }

// Each scenario starts with a separate set of actors.
struct Match {
    UWorld world;
    APlayerController controller;
    ASpearmanCharacter player;
    ASpearmanGuard guardActor;
    ASpearmanObjective objective;
    UInputComponent input;

    Match() {
        player.world = controller.world = guardActor.world = objective.world = &world;
        world.actors = {&player, &guardActor, &objective};
        player.Controller = &controller;
        world.player = &player;
        guardActor.pos = {100, 0, 0};
        guardActor.BeginPlay();
        world.sweepResult = &guardActor;
        objective.pos = {150, 0, 0};
        player.SetupPlayerInputComponent(&input);
        engine.last.clear();
    }

    // Dispatch a configured logical key, bypassing platform and device APIs.
    void key(const std::string& k, int mode = IE_Pressed) {
        const auto& m = keys.at(k);
        if (m.axis) throw std::runtime_error(k);
        auto& b = input.actions.at({m.name, mode});
        if (world.paused && !b.bExecuteWhenPaused) return;
        b.f();
        visited.insert(k);
        actions.insert({m.name, mode});
    }
    void axis(const std::string& k, float value = 1) {
        const auto& m = keys.at(k);
        if (!m.axis) throw std::runtime_error(k);
        if (world.paused) return;
        input.axes.at(m.name)(value * m.scale);
        visited.insert(k);
        axes.insert(m.name);
    }
    void tick(float now) { world.now = now; player.Tick(world.dt); }
    void guard(float now) { world.now = now; guardActor.Tick(world.dt); }
    float pitch(const std::string& name) const { return player.pieces.at(name)->rot.Pitch; }
    void sweep(bool kick, FVector start, FVector end) const {
        const auto& s = world.sweeps.at(world.sweeps.size() - 1);
        CHECK(s.q.tag == "LanceStrike" && s.q.ignore == &player && s.channel == ECC_Visibility);
        CHECK(vec(s.start, start) && vec(s.end, end));
        CHECK(s.shape.radius == (kick ? 25 : 20) && s.shape.height == 0);
    }
};

struct Controls {
    std::string name, punch, kick, block, dodge, jump, sprint, pause, restart, use;
};
const Controls mouse{
    "Keyboard/mouse", "LeftMouseButton", "F", "RightMouseButton", "LeftControl",
    "SpaceBar", "LeftShift", "P", "R", "E"
};
const Controls pad{
    "Controller", "Gamepad_FaceButton_Right", "Gamepad_FaceButton_Top", "Gamepad_LeftTrigger",
    "Gamepad_RightShoulder", "Gamepad_FaceButton_Bottom", "Gamepad_LeftShoulder",
    "Gamepad_Special_Left", "Gamepad_Special_Right", "Gamepad_FaceButton_Left"
};

void run(const std::string& name, const std::function<void(Match&)>& test) {
    const int before = checks;
    ++tests;
    try {
        Match m;
        test(m);
        std::cout << "PASS " << name << " (" << checks - before << " checks)\n";
    } catch (const std::exception& e) {
        ++failed;
        std::cout << "FAIL " << name << " " << e.what() << "\n";
    }
}
} // namespace replay
