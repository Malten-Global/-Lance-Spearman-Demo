#include "SpearmanGuard.h"
#include "SpearmanCharacter.h"
#include "Components/StaticMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Kismet/GameplayStatics.h"
#include "Engine/World.h"
#include "CollisionQueryParams.h"
#include "CollisionShape.h"
#include "Engine/StaticMesh.h"
#include "Engine/Engine.h"
#include "UObject/ConstructorHelpers.h"
ASpearmanGuard::ASpearmanGuard(){
 PrimaryActorTick.bCanEverTick=true;
 // Keep the collider unscaled; visual proportions must not resize the patrol capsule.
 Collision=CreateDefaultSubobject<UCapsuleComponent>(TEXT("GuardCollision"));
 Collision->InitCapsuleSize(24.f,90.f);
 Collision->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
 Collision->SetCollisionObjectType(ECC_Pawn);
 Collision->SetCollisionResponseToAllChannels(ECR_Block);
 Collision->SetCollisionResponseToChannel(ECC_Camera,ECR_Ignore);
 Collision->SetGenerateOverlapEvents(false);
 SetRootComponent(Collision);
 Body=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("GuardBody"));
 Body->SetupAttachment(Collision);
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
 if(Shape.Succeeded())Body->SetStaticMesh(Shape.Object);
 Body->SetRelativeScale3D(FVector(.45f,.45f,1.8f));
 Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void ASpearmanGuard::BeginPlay(){Super::BeginPlay();Origin=GetActorLocation();}
void ASpearmanGuard::Tick(float Dt){
 Super::Tick(Dt);
 if(IsDefeated() || !GetWorld()) return;
 const float Now=GetWorld()->GetTimeSeconds();
 if(Now < StaggerUntil) return;
 ASpearmanCharacter* Player=Cast<ASpearmanCharacter>(UGameplayStatics::GetPlayerCharacter(this,0));
 // Only attack within reach and clear line of sight. A telegraphed windup gives time to block or dodge.
 bool bCanReach=false;
 if(Player && !Player->IsDown() && FVector::Dist(GetActorLocation(),Player->GetActorLocation()) <= 160.f) {
  FHitResult Hit;
  FCollisionQueryParams Query(SCENE_QUERY_STAT(GuardStrike),false,this);
  Query.AddIgnoredActor(Player);
  bCanReach=!GetWorld()->LineTraceSingleByChannel(Hit,GetActorLocation()+FVector(0,0,30),Player->GetActorLocation()+FVector(0,0,30),ECC_Visibility,Query);
 }
 if(bCanReach) {
  const FVector Facing=(Player->GetActorLocation()-GetActorLocation()).GetSafeNormal2D();
  if(!Facing.IsNearlyZero()) SetActorRotation(Facing.Rotation());
  if(bWindingUp && Now >= WindupEndsAt) {
   bWindingUp=false;
   NextAttackAt=Now+1.15f;
   Player->ReceiveGuardStrike(GetActorLocation());
  } else if(!bWindingUp && Now >= NextAttackAt) {
   bWindingUp=true;
   WindupEndsAt=Now+.45f;
  }
  Body->SetRelativeRotation(FRotator(bWindingUp ? -18.f : 0.f,0,0));
  return;
 }
 bWindingUp=false;
 Body->SetRelativeRotation(FRotator::ZeroRotator);
 const FVector End=Origin+FVector(PatrolDistance,0,0);
 const FVector Goal=bGoingOut?End:Origin;
 const FVector Start = GetActorLocation();
 const FVector Next = FMath::VInterpConstantTo(Start, Goal, Dt, WalkSpeed);
 const FVector Direction = (Goal - Start).GetSafeNormal2D();
 if (!Direction.IsNearlyZero()) SetActorRotation(Direction.Rotation());

 // Check the entire step, so a long frame cannot carry a patrol through a stall.
 FHitResult Obstacle;
 FCollisionQueryParams PatrolQuery(SCENE_QUERY_STAT(GuardPatrol), false, this);
 const bool bBlocked = GetWorld()->SweepSingleByChannel(
  Obstacle, Start, Next, FQuat::Identity, ECC_Pawn,
  FCollisionShape::MakeCapsule(Collision->GetScaledCapsuleRadius(), Collision->GetScaledCapsuleHalfHeight()), PatrolQuery);
 if (bBlocked) {
  bGoingOut = !bGoingOut;
 } else {
  SetActorLocation(Next);
  if (FVector::DistSquared2D(Next, Goal) < FMath::Square(15.f)) bGoingOut = !bGoingOut;
 }
 AlertCooldown=FMath::Max(0.f,AlertCooldown-Dt);
 if(!Player||Player->IsDown()||AlertCooldown>0.f||FVector::Dist2D(Player->GetActorLocation(),GetActorLocation())>DetectionRadius)return;
 const FVector ToPlayer = (Player->GetActorLocation() - GetActorLocation()).GetSafeNormal2D();
 // A 120-degree field of view gives the player a readable approach from behind.
 if (FVector::DotProduct(GetActorForwardVector(), ToPlayer) < .5f) return;
 FHitResult Hit;
 const FVector Eye=GetActorLocation()+FVector(0,0,90);
 const FVector Target=Player->GetActorLocation()+FVector(0,0,60);
 FCollisionQueryParams Params(SCENE_QUERY_STAT(GuardVision),false,this);
 const bool Blocked=GetWorld()->LineTraceSingleByChannel(Hit,Eye,Target,ECC_Visibility,Params) && Hit.GetActor()!=Player;
 if(!Blocked){
  AlertCooldown=5.f;
  if(GEngine)GEngine->AddOnScreenDebugMessage(-1,4.f,FColor::Red,TEXT("GUARD ALERT: You were spotted! Keep your distance and use cover."));
 }
}
void ASpearmanGuard::ReceiveStrike(int32 Damage)
{
 if (IsDefeated() || Damage <= 0 || !GetWorld()) return;
 HitsRemaining=FMath::Max(0,HitsRemaining-Damage);
 const float Now=GetWorld()->GetTimeSeconds();
 StaggerUntil=Now+.25f;
 NextAttackAt=Now+.60f;
 bWindingUp=false;
 Body->SetRelativeRotation(FRotator(0,0,15.f));
 if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 2.f, FColor::Yellow,
  FString::Printf(TEXT("Guard: %d hits remaining"), HitsRemaining));
 if (IsDefeated()) {
  SetActorEnableCollision(false);
  SetActorTickEnabled(false);
  Body->SetRelativeRotation(FRotator(0.f, 0.f, 90.f));
  Body->SetRelativeLocation(FVector(0.f, 0.f, -75.f));
 }
}
