#pragma once
// Engine-independent combat state. Times are seconds of game time (paused time is excluded).
namespace SpearmanCombat {
struct State {
 int Health = 100;
 bool Blocking = false;
 float AttackReadyAt = 0.f, DodgeReadyAt = 0.f, DodgeUntil = 0.f;
 float ComboUntil = 0.f, PoseUntil = 0.f;
 int Combo = 0;
 enum class Pose { None, RightPunch, LeftPunch, Kick };
 Pose CurrentPose = Pose::None;
 bool Down() const { return Health <= 0; }
 bool Dodging(float Now) const { return Now < DodgeUntil; }
 bool BeginStrike(float Now, bool Kick) {
  if (Down() || Blocking || Dodging(Now) || Now < AttackReadyAt) return false;
  if (Kick) {
   Combo = 0; ComboUntil = 0.f; CurrentPose = Pose::Kick;
   AttackReadyAt = Now + .75f; PoseUntil = Now + .30f;
  } else {
   Combo = Now < ComboUntil ? (Combo % 2) + 1 : 1;
   ComboUntil = Now + .85f;
   CurrentPose = Combo == 1 ? Pose::RightPunch : Pose::LeftPunch;
   AttackReadyAt = Now + .35f; PoseUntil = Now + .22f;
  }
  return true;
 }
 bool BeginDodge(float Now) {
  if (Down() || Dodging(Now) || Now < DodgeReadyAt || Now < AttackReadyAt) return false;
  Blocking = false; Combo = 0; ComboUntil = 0.f;
  DodgeUntil = Now + .30f; DodgeReadyAt = Now + 1.1f; PoseUntil = 0.f;
  return true;
 }
 void SetBlock(bool Held, float Now) {
  Blocking = Held && !Down() && !Dodging(Now) && Now >= AttackReadyAt;
 }
 int TakeHit(float Now, bool FacingAttacker, int Damage) {
  if (Down() || Dodging(Now) || Damage <= 0) return 0;
  const int Applied = Blocking && FacingAttacker ? (Damage + 3) / 4 : Damage;
  const int Lost = Applied < Health ? Applied : Health;
  Health -= Lost;
  if (Down()) Blocking = false;
  return Lost;
 }
};
}
