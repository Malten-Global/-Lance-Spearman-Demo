#include "../Source/LanceSpearman/SpearmanCombatRules.h"
#include <cassert>
#include <iostream>
using SpearmanCombat::State;
int main() {
 State s;
 assert(s.Health == 100 && !s.Down());
 assert(s.BeginStrike(0.f,false) && s.CurrentPose==State::Pose::RightPunch);
 assert(!s.BeginStrike(.1f,false));
 assert(s.BeginStrike(.4f,false) && s.CurrentPose==State::Pose::LeftPunch);
 assert(s.BeginStrike(1.3f,false) && s.CurrentPose==State::Pose::RightPunch);
 assert(s.BeginStrike(1.7f,true) && s.CurrentPose==State::Pose::Kick);
 assert(!s.BeginStrike(2.f,false));
 s.SetBlock(true,2.f); assert(!s.Blocking);
 s.SetBlock(true,2.5f); assert(s.Blocking);
 assert(!s.BeginStrike(2.5f,false));
 assert(s.TakeHit(2.5f,true,15)==4 && s.Health==96);
 assert(s.TakeHit(2.5f,false,15)==15 && s.Health==81);
 assert(s.BeginDodge(2.5f) && !s.Blocking);
 assert(s.TakeHit(2.6f,false,15)==0);
 assert(!s.BeginStrike(2.6f,false) && !s.BeginDodge(2.7f));
 assert(s.TakeHit(2.9f,false,15)==15);
 assert(!s.BeginDodge(3.f));
 assert(s.BeginDodge(3.7f));
 assert(s.TakeHit(4.1f,false,1000)==66 && s.Down());
 assert(!s.BeginStrike(5.f,true) && !s.BeginDodge(5.f));
 s.SetBlock(true,5.f); assert(!s.Blocking);
 assert(s.TakeHit(5.f,false,10)==0);
 State fresh; assert(fresh.Health==100 && fresh.BeginStrike(0.f,false));
 std::cout<<"Combat rules: all assertions passed\n";
}
