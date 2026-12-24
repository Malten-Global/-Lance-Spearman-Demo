// Single translation unit for isolated simulation. No Unreal modules are linked.
#include "MockEngine.hpp"
#include "extracted/SpearmanCharacter.cpp"
#include "extracted/SpearmanGuard.cpp"
#include "extracted/SpearmanObjective.cpp"
#include "Fixture.hpp"

int main() {
    using namespace replay;
    std::cout << "Offline C++17. Actual Character, CombatRules, Guard and Objective. Mock engine only.\n";

    run("Configured input counts", [](Match& m) {
        CHECK(keys.size() == 29);
        CHECK(m.input.actions.size() == 12);
        CHECK(m.input.axes.size() == 6);
    });

    run("Walking directions, stick scale, mouse and camera-relative movement", [](Match& m) {
        m.axis("W");
        CHECK(vec(m.player.last, {1, 0, 0}));
        m.axis("S");
        CHECK(vec(m.player.last, {-1, 0, 0}));
        m.axis("A");
        CHECK(vec(m.player.last, {0, -1, 0}));
        m.axis("D");
        CHECK(vec(m.player.last, {0, 1, 0}));
        m.axis("MouseX", 0.8f);
        CHECK(closeTo(m.player.yaw, 0.8f));
        m.axis("MouseY", 0.2f);
        CHECK(closeTo(m.player.pitch, -0.2f));
        m.controller.rot.Yaw = 90;
        m.axis("Gamepad_LeftY", 0.5f);
        CHECK(vec(m.player.last, {0, 0.5f, 0}));
        m.axis("Gamepad_LeftX", -0.25f);
        CHECK(vec(m.player.last, {0.25f, 0, 0}));
    });

    run("Right stick synthetic 30/60/120 Hz", [](Match& m) {
        for (int hz : {30, 60, 120}) {
            m.player.yaw = m.player.pitch = 0;
            m.world.dt = 1.f / static_cast<float>(hz);
            for (int i = 0; i < 2 * hz; ++i) {
                m.axis("Gamepad_RightX");
                m.axis("Gamepad_RightY", 0.5f);
            }
            CHECK(closeTo(m.player.yaw, 180) && closeTo(m.player.pitch, -90));
        }
    });

    for (const auto& k : {mouse, pad}) {
        auto test = [&](const std::string& n, const std::function<void(Match&)>& f) {
            run(k.name + " " + n, f);
        };

        // Record hold behavior without imposing a new design rule for a dodge.
        for (const auto& held : {k.block, k.sprint}) {
            Match observed;
            observed.key(held);
            observed.key(k.dodge);
            observed.tick(0.5f);
            const bool restored = held == k.block ? observed.player.IsBlocking()
                : observed.player.movement.MaxWalkSpeed == 650.f;
            std::cout << "OBSERVED " << k.name << " holding " << held << " through dodge: "
                      << (restored ? "resumed" : "inactive after recovery") << "\n";
        }

        test("right-left-right punches, cooldown and defeat", [&](Match& m) {
            m.controller.rot.Yaw = 90;
            m.guardActor.pos = {0, 100, 0};
            m.key(k.punch);
            m.tick(0);
            CHECK(m.world.sweeps.size() == 1);
            m.sweep(false, {0, 0, 35}, {0, 140, 35});
            CHECK(engine.last == "Guard: 2 hits remaining");
            CHECK(m.pitch("RightShoulder") == 90 && m.pitch("LeftShoulder") == 0);
            CHECK(m.guardActor.pieces.at("GuardBody")->rot.Roll == 15);
            m.tick(0.22f);
            CHECK(m.pitch("RightShoulder") == 0);
            m.tick(0.349f);
            m.key(k.kick);
            m.key(k.punch);
            CHECK(m.world.sweeps.size() == 1);
            m.world.now = 0.35f;
            m.key(k.punch);
            m.tick(0.35f);
            CHECK(m.pitch("LeftShoulder") == 90 && m.pitch("RightShoulder") == 0);
            CHECK(engine.last == "Guard: 1 hits remaining");
            CHECK(!m.guardActor.IsDefeated());
            m.world.now = 0.70f;
            m.key(k.punch);
            m.tick(0.70f);
            CHECK(m.pitch("RightShoulder") == 90);
            CHECK(m.world.sweeps.size() == 3);
            CHECK(engine.last == "Guard: 0 hits remaining");
            CHECK(m.guardActor.IsDefeated() && !m.guardActor.collision && !m.guardActor.ticking);
        });

        test("kick then punch, reach, offsets, cooldown and defeat", [&](Match& m) {
            m.key(k.kick);
            m.tick(0);
            CHECK(m.world.sweeps.size() == 1);
            m.sweep(true, {0, 0, 0}, {180, 0, 0});
            CHECK(m.pitch("RightHip") == 80);
            CHECK(engine.last == "Guard: 1 hits remaining");
            m.tick(0.30f);
            CHECK(m.pitch("RightHip") == 0);
            m.world.now = 0.749f;
            m.key(k.punch);
            m.key(k.kick);
            CHECK(m.world.sweeps.size() == 1);
            m.world.now = 0.75f;
            m.key(k.punch);
            CHECK(m.world.sweeps.size() == 2 && m.guardActor.IsDefeated());
            m.sweep(false, {0, 0, 35}, {140, 0, 35});
        });

        test("miss, obstruction, airborne restriction", [&](Match& m) {
            AActor wall;
            m.world.sweepResult = &wall;
            m.key(k.kick);
            CHECK(m.world.sweeps.size() == 1 && engine.last.empty());
            m.world.now = 0.8f;
            m.world.sweepResult = nullptr;
            m.key(k.punch);
            CHECK(m.world.sweeps.size() == 2 && engine.last.empty());
            m.player.movement.ground = false;
            m.world.now = 2;
            m.key(k.punch);
            m.key(k.kick);
            m.key(k.dodge);
            m.key(k.block);
            CHECK(m.world.sweeps.size() == 2 && !m.player.IsBlocking() && !m.player.IsDodging());
            m.player.movement.ground = true;
            m.world.sweepResult = &m.guardActor;
            m.key(k.punch);
            CHECK(engine.last == "Guard: 2 hits remaining");
        });

        test("block direction, guard windup and release", [&](Match& m) {
            m.key(k.block);
            m.tick(0);
            CHECK(m.player.IsBlocking() && m.player.movement.MaxWalkSpeed == 160);
            CHECK(m.pitch("LeftShoulder") == 65 && m.pitch("RightShoulder") == 65);
            m.key(k.punch);
            m.key(k.kick);
            m.key(k.jump);
            CHECK(m.world.sweeps.empty() && !m.player.jumping);
            m.guard(0);
            CHECK(m.guardActor.pieces.at("GuardBody")->rot.Pitch == -18);
            m.guard(0.449f);
            CHECK(m.player.GetHealth() == 100);
            m.guard(0.45f);
            CHECK(m.player.GetHealth() == 96);
            m.player.ReceiveGuardStrike({-50, 0, 0});
            CHECK(m.player.GetHealth() == 81);
            m.key(k.block, IE_Released);
            CHECK(!m.player.IsBlocking() && m.player.movement.MaxWalkSpeed == 350);
            m.key(k.kick);
            CHECK(engine.last == "Guard: 1 hits remaining");
        });

        test("stationary dodge, launch request, protection and cooldown", [&](Match& m) {
            m.key(k.block);
            m.key(k.dodge);
            CHECK(!m.player.IsBlocking() && m.player.IsDodging());
            CHECK(vec(m.player.launch, {-650, 0, 150}));
            m.key(k.punch);
            m.key(k.kick);
            m.key(k.jump);
            m.axis(k.name == pad.name ? "Gamepad_LeftY" : "W");
            CHECK(m.world.sweeps.empty() && !m.player.jumping && m.player.moves == 0);
            m.world.now = 0.299f;
            m.player.ReceiveGuardStrike(m.guardActor.pos);
            CHECK(m.player.GetHealth() == 100);
            m.world.now = 0.30f;
            m.player.ReceiveGuardStrike(m.guardActor.pos);
            CHECK(m.player.GetHealth() == 85);
            m.world.now = 1.099f;
            m.key(k.dodge);
            CHECK(m.player.launches == 1);
            m.axis(k.name == pad.name ? "Gamepad_LeftX" : "D");
            m.world.now = 1.1f;
            m.key(k.dodge);
            CHECK(m.player.launches == 2 && vec(m.player.launch, {0, 650, 150}));
        });

        test("sprint, jump, pause, releases, resume and restart request", [&](Match& m) {
            m.key(k.sprint);
            m.key(k.jump);
            CHECK(m.player.movement.MaxWalkSpeed == 650 && m.player.jumping);
            m.key(k.pause);
            CHECK(m.world.paused && !m.player.jumping && m.player.movement.MaxWalkSpeed == 350);
            m.key(k.jump, IE_Released);
            m.key(k.sprint, IE_Released);
            m.key(k.kick);
            m.key(k.punch);
            CHECK(m.world.sweeps.empty());
            m.key(k.pause);
            CHECK(!m.world.paused);
            m.key(k.block);
            m.key(k.pause);
            m.key(k.block, IE_Released);
            CHECK(!m.player.IsBlocking());
            m.key(k.restart);
            CHECK(!m.world.paused && m.world.requested == "Market");
        });

        test("guard lock, blocked interaction, pickup and extraction", [&](Match& m) {
            m.key(k.use);
            CHECK(!m.objective.HasPackage());
            m.key(k.punch);
            m.world.now = 0.4f;
            m.key(k.kick);
            CHECK(m.guardActor.IsDefeated());
            m.world.occluded = true;
            m.key(k.use);
            CHECK(!m.objective.HasPackage());
            m.world.occluded = false;
            m.objective.pos = {240, 0, 0};
            m.key(k.use);
            CHECK(!m.objective.HasPackage());
            m.objective.pos = {239, 0, 0};
            m.key(k.use);
            CHECK(m.objective.HasPackage() && !m.objective.IsComplete());
            m.key(k.use);
            CHECK(!m.objective.IsComplete());
            m.player.pos = {1200, -550, 140};
            m.key(k.use);
            CHECK(m.objective.IsComplete() && !m.objective.pieces.at("ContactMarker")->visible);
        });

        test("defeat blocks movement, combat and pickup but permits restart", [&](Match& m) {
            m.world.actors = {&m.player, &m.objective};
            for (int i = 0; i < 7; ++i) {
                m.world.now = 2.f * static_cast<float>(i);
                m.player.ReceiveGuardStrike(m.guardActor.pos);
            }
            CHECK(m.player.GetHealth() == 0 && m.player.IsDown() &&
                  m.player.movement.stopped && m.player.movement.disabled);
            m.key(k.punch);
            m.key(k.kick);
            m.key(k.use);
            m.key(k.block);
            m.key(k.dodge);
            m.key(k.jump);
            m.axis(k.name == pad.name ? "Gamepad_LeftY" : "W");
            CHECK(m.world.sweeps.empty() && !m.objective.HasPackage() && !m.player.IsBlocking() &&
                  m.player.launches == 0 && !m.player.jumping && m.player.moves == 0);
            m.key(k.restart);
            CHECK(m.world.requested == "Market");
        });
    }

    run("Escape pause/resume", [](Match& m) {
        m.key("Escape");
        CHECK(m.world.paused);
        m.key("Escape");
        CHECK(!m.world.paused);
    });

    run("Guard strike interrupted by punch", [](Match& m) {
        m.guard(0);
        m.world.now = 0.35f;
        m.key("LeftMouseButton");
        m.guard(0.45f);
        m.guard(0.60f);
        CHECK(m.player.GetHealth() == 100);
        m.guard(1);
        m.guard(1.5f);
        CHECK(m.player.GetHealth() == 85);
    });

    run("Guard line of sight blocked", [](Match& m) {
        m.world.occluded = true;
        m.guard(0);
        m.guard(0.5f);
        CHECK(m.player.GetHealth() == 100);
        CHECK(m.guardActor.pieces.at("GuardBody")->rot.Pitch == 0);
    });

    run("Mapping coverage", [](Match& m) {
        CHECK(visited.size() == keys.size());
        CHECK(actions.size() == m.input.actions.size());
        CHECK(axes.size() == m.input.axes.size());
    });

    std::cout << "RESULT " << tests - failed << "/" << tests << " scenarios passed, "
              << checks << " checks executed. Mapped inputs " << visited.size() << "/"
              << keys.size() << ", action handlers " << actions.size() << "/12, axes "
              << axes.size() << "/6.\n";
    return failed ? 1 : 0;
}
