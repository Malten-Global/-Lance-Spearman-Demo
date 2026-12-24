// Standalone C++17 tests for v0.2.0 combat state. No engine or input device needed.
// c++ -std=c++17 -Wall -Wextra -Werror Tests/CombatEdgeTests.cpp -o edge-test
#include "../Source/LanceSpearman/SpearmanCombatRules.h"
#include <cmath>
#include <exception>
#include <initializer_list>
#include <iostream>
#include <stdexcept>
#include <string>

namespace {
using SpearmanCombat::State;
using Pose = State::Pose;
int checks = 0;

// Keep checks enabled even when the compiler defines NDEBUG.
void check(bool result, const char* expression, int line) {
    ++checks;
    if (!result) {
        throw std::runtime_error("line " + std::to_string(line) + " failed: " + expression);
    }
}
#define CHECK(expr) check((expr), #expr, __LINE__)

// One representable game-time step before a positive deadline.
float before(float deadline) { return std::nextafter(deadline, 0.0f); }
bool punch(State& s, float t) { return s.BeginStrike(t, false); }
bool kick(State& s, float t) { return s.BeginStrike(t, true); }

void newLife() {
    State s;
    CHECK(s.Health == 100 && !s.Down());
    CHECK(!s.Blocking && !s.Dodging(0.0f));
    CHECK(s.CurrentPose == Pose::None && s.Combo == 0);
    CHECK(s.AttackReadyAt == 0.0f && s.DodgeReadyAt == 0.0f);
    CHECK(punch(s, 0.0f));
    CHECK(s.CurrentPose == Pose::RightPunch);
}

void punchRecovery() {
    State s;
    CHECK(punch(s, 0.0f));
    CHECK(s.PoseUntil == 0.22f && s.AttackReadyAt == 0.35f && s.ComboUntil == 0.85f);
    CHECK(!punch(s, 0.0f));
    CHECK(!kick(s, s.PoseUntil));
    CHECK(!punch(s, before(0.35f)));
    CHECK(!s.BeginDodge(before(0.35f)));
    s.SetBlock(true, before(0.35f));
    CHECK(!s.Blocking);
    CHECK(s.CurrentPose == Pose::RightPunch && s.Combo == 1 && s.AttackReadyAt == 0.35f);
    CHECK(punch(s, 0.35f));
    CHECK(s.CurrentPose == Pose::LeftPunch && s.Combo == 2);
    CHECK(punch(s, 0.70f));
    CHECK(s.CurrentPose == Pose::RightPunch && s.Combo == 1);
    CHECK(punch(s, 1.10f));
    CHECK(s.CurrentPose == Pose::LeftPunch);
}

void comboExpiry() {
    State s;
    CHECK(punch(s, 0.0f));
    State early = s;
    CHECK(punch(early, before(0.85f)));
    CHECK(early.CurrentPose == Pose::LeftPunch);
    CHECK(punch(s, 0.85f));
    CHECK(s.CurrentPose == Pose::RightPunch);
    CHECK(punch(s, 2.0f));
    CHECK(s.CurrentPose == Pose::RightPunch);
}

void kickRecovery() {
    State s;
    CHECK(kick(s, 0.0f));
    CHECK(s.CurrentPose == Pose::Kick && s.PoseUntil == 0.30f && s.AttackReadyAt == 0.75f);
    CHECK(!punch(s, s.PoseUntil));
    CHECK(!kick(s, before(0.75f)));
    CHECK(!punch(s, before(0.75f)));
    CHECK(!s.BeginDodge(before(0.75f)));
    s.SetBlock(true, before(0.75f));
    CHECK(!s.Blocking && s.CurrentPose == Pose::Kick && s.AttackReadyAt == 0.75f);
    State repeat = s;
    CHECK(kick(repeat, 0.75f));
    CHECK(repeat.CurrentPose == Pose::Kick && repeat.AttackReadyAt == 1.50f);
    CHECK(punch(s, 0.75f));
    CHECK(s.CurrentPose == Pose::RightPunch);
}

void mixedAttacks() {
    State s;
    CHECK(punch(s, 0.0f));
    CHECK(punch(s, 0.4f));
    CHECK(s.CurrentPose == Pose::LeftPunch);
    CHECK(!kick(s, before(s.AttackReadyAt)));
    CHECK(kick(s, s.AttackReadyAt));
    CHECK(s.CurrentPose == Pose::Kick && s.Combo == 0 && s.ComboUntil == 0.0f);
    CHECK(!punch(s, before(s.AttackReadyAt)));
    CHECK(punch(s, s.AttackReadyAt));
    CHECK(s.CurrentPose == Pose::RightPunch);
    CHECK(kick(s, s.AttackReadyAt));
    CHECK(s.CurrentPose == Pose::Kick);
}

void blockAndRelease() {
    State s;
    CHECK(kick(s, 0.0f));
    s.SetBlock(true, 0.5f);
    CHECK(!s.Blocking);
    s.SetBlock(true, 0.75f);
    CHECK(s.Blocking);
    CHECK(!punch(s, 0.8f) && !kick(s, 0.8f));
    CHECK(s.TakeHit(0.9f, true, 15) == 4 && s.Health == 96);
    CHECK(s.TakeHit(1.0f, false, 15) == 15 && s.Health == 81);
    CHECK(s.TakeHit(1.1f, true, 1) == 1);
    CHECK(s.TakeHit(1.2f, true, 4) == 1);
    CHECK(s.TakeHit(1.3f, true, 5) == 2 && s.Health == 77);
    s.SetBlock(false, 1.4f);
    CHECK(!s.Blocking);
    CHECK(s.TakeHit(1.4f, true, 15) == 15 && s.Health == 62);
    CHECK(punch(s, 1.4f));
}

void dodgeProtection() {
    State s;
    s.SetBlock(true, 0.0f);
    CHECK(s.Blocking && s.BeginDodge(0.0f));
    CHECK(!s.Blocking && s.Dodging(0.0f));
    CHECK(s.DodgeUntil == 0.30f && s.DodgeReadyAt == 1.10f);
    CHECK(s.TakeHit(0.0f, true, 15) == 0);
    CHECK(!s.BeginDodge(0.1f));
    CHECK(!punch(s, before(0.30f)) && !kick(s, before(0.30f)));
    s.SetBlock(true, before(0.30f));
    CHECK(!s.Blocking);
    CHECK(s.TakeHit(before(0.30f), false, 15) == 0 && s.Health == 100);
    CHECK(!s.Dodging(0.30f));
    CHECK(s.TakeHit(0.30f, false, 15) == 15 && s.Health == 85);
    State after = s;
    CHECK(kick(after, 0.30f));
    CHECK(!s.BeginDodge(before(1.10f)));
    CHECK(s.BeginDodge(1.10f));
}

void dodgeCancelsCombo() {
    State s;
    CHECK(punch(s, 0.0f));
    CHECK(!s.BeginDodge(before(s.AttackReadyAt)));
    CHECK(s.BeginDodge(s.AttackReadyAt));
    CHECK(s.Combo == 0 && s.ComboUntil == 0.0f && s.PoseUntil == 0.0f);
    CHECK(punch(s, s.DodgeUntil));
    CHECK(s.CurrentPose == Pose::RightPunch);
    CHECK(kick(s, s.AttackReadyAt));
    CHECK(!s.BeginDodge(s.DodgeReadyAt)); // Kick recovery still blocks a second dodge.
    CHECK(s.BeginDodge(s.AttackReadyAt));
}

void defeatAndReset() {
    State s;
    CHECK(s.TakeHit(0.0f, false, 0) == 0);
    CHECK(s.TakeHit(0.0f, true, -10) == 0 && s.Health == 100);
    for (int i = 0; i < 6; ++i) {
        CHECK(s.TakeHit(2.0f * static_cast<float>(i), true, 15) == 15);
    }
    CHECK(s.Health == 10 && !s.Down());
    CHECK(s.TakeHit(12.0f, false, 15) == 10 && s.Health == 0);
    CHECK(s.Down());
    s.SetBlock(true, 13.0f);
    CHECK(!s.Blocking && !punch(s, 13.0f) && !kick(s, 13.0f) && !s.BeginDodge(13.0f));
    CHECK(s.TakeHit(14.0f, true, 15) == 0 && s.Health == 0);
    s = State{};
    CHECK(s.Health == 100 && !s.Down() && kick(s, 0.0f));
    s.SetBlock(true, 1.0f);
    CHECK(s.Blocking);
    CHECK(s.TakeHit(1.0f, true, 400) == 100 && s.Down() && !s.Blocking);
}

// Discrete input attempts at synthetic game times. No FPS or device claim.
void inputCadence() {
    for (int fps : {30, 60, 120}) {
        State s;
        CHECK(punch(s, 0.0f));
        int firstPunch = -1;
        for (int frame = 1; frame <= fps; ++frame) {
            if (punch(s, static_cast<float>(frame) / static_cast<float>(fps))) {
                firstPunch = frame;
                break;
            }
        }
        CHECK(firstPunch == (35 * fps + 99) / 100);
        CHECK(s.CurrentPose == Pose::LeftPunch);
        State k;
        CHECK(kick(k, 0.0f));
        int firstKick = -1;
        for (int frame = 1; frame <= fps; ++frame) {
            if (kick(k, static_cast<float>(frame) / static_cast<float>(fps))) {
                firstKick = frame;
                break;
            }
        }
        CHECK(firstKick == (75 * fps + 99) / 100);
        CHECK(k.CurrentPose == Pose::Kick);
    }
}

struct Test { const char* name; void (*run)(); };
} // namespace

int main() {
    const Test tests[] = {
        {"Initial state and first punch", newLife},
        {"Punch recovery and hand alternation", punchRecovery},
        {"Combo expiry boundary", comboExpiry},
        {"Kick recovery and repeat kick", kickRecovery},
        {"Punch, punch, kick, punch, kick", mixedAttacks},
        {"Block timing, direction, damage and release", blockAndRelease},
        {"Dodge protection and cooldown", dodgeProtection},
        {"Dodge cancellation and mixed cooldowns", dodgeCancelsCombo},
        {"Damage, defeat and fresh state", defeatAndReset},
        {"Simulated input attempts at 30, 60 and 120 Hz", inputCadence}
    };
    int passed = 0;
    int failed = 0;
    for (const auto& test : tests) {
        try {
            test.run();
            ++passed;
            std::cout << "PASS  " << test.name << '\n';
        } catch (const std::exception& e) {
            ++failed;
            std::cerr << "FAIL  " << test.name << "  " << e.what() << '\n';
        }
    }
    std::cout << "Combat state only: " << passed << " passed, " << failed
              << " failed, " << checks << " checks evaluated\n";
    return failed == 0 ? 0 : 1;
}
