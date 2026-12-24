#include "SpearmanCharacter.h"
#include "SpearmanObjective.h"
#include "SpearmanGuard.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/InputComponent.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
#include "CollisionQueryParams.h"
#include "CollisionShape.h"
#include "EngineUtils.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SceneComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
#include "Kismet/GameplayStatics.h"
#include "GameFramework/PlayerController.h"
ASpearmanCharacter::ASpearmanCharacter() {
 PrimaryActorTick.bCanEverTick = true;
 // A jointed stand-in makes the playable silhouette visible using packaged engine content.
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 auto AddPart = [&](FName Name, USceneComponent* Parent, FVector Position, FVector Scale)
 {
  auto* Part = CreateDefaultSubobject<UStaticMeshComponent>(Name);
  Part->SetupAttachment(Parent);
  Part->SetRelativeLocation(Position);
  Part->SetRelativeScale3D(Scale);
  Part->SetStaticMesh(Sphere.Object);
  Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  Part->SetGenerateOverlapEvents(false);
  Part->SetCanEverAffectNavigation(false);
 };
 auto AddJoint = [&](FName Name, FVector Position)
 {
  auto* Joint = CreateDefaultSubobject<USceneComponent>(Name);
  Joint->SetupAttachment(RootComponent);
  Joint->SetRelativeLocation(Position);
  return Joint;
 };
 AddPart(TEXT("Jacket"), RootComponent, FVector(0,0,15), FVector(.32,.47,.67));
 AddPart(TEXT("Head"), RootComponent, FVector(0,0,61), FVector(.22,.22,.29));
 AddPart(TEXT("HatBrim"), RootComponent, FVector(2,0,71), FVector(.32,.31,.04));
 AddPart(TEXT("HatCrown"), RootComponent, FVector(0,0,75), FVector(.23,.23,.12));
 LeftHip = AddJoint(TEXT("LeftHip"), FVector(0,-11,-13));
 RightHip = AddJoint(TEXT("RightHip"), FVector(0,11,-13));
 LeftShoulder = AddJoint(TEXT("LeftShoulder"), FVector(0,-24,36));
 RightShoulder = AddJoint(TEXT("RightShoulder"), FVector(0,24,36));
 AddPart(TEXT("LeftLeg"), LeftHip, FVector(0,0,-35), FVector(.17,.18,.72));
 AddPart(TEXT("RightLeg"), RightHip, FVector(0,0,-35), FVector(.17,.18,.72));
 AddPart(TEXT("LeftArm"), LeftShoulder, FVector(0,0,-25), FVector(.14,.14,.54));
 AddPart(TEXT("RightArm"), RightShoulder, FVector(0,0,-25), FVector(.14,.14,.54));
 CameraBoom=CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
 CameraBoom->SetupAttachment(RootComponent); CameraBoom->TargetArmLength=420.f;
 CameraBoom->bUsePawnControlRotation=true;
 FollowCamera=CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
 FollowCamera->SetupAttachment(CameraBoom); FollowCamera->bUsePawnControlRotation=false;
 bUseControllerRotationYaw=false; GetCharacterMovement()->bOrientRotationToMovement=true;
 GetCharacterMovement()->RotationRate=FRotator(0,540,0);
 GetCharacterMovement()->MaxWalkSpeed=350.f;
}
void ASpearmanCharacter::SetupPlayerInputComponent(UInputComponent* Input) {
 Super::SetupPlayerInputComponent(Input);
 Input->BindAxis("MoveForward",this,&ASpearmanCharacter::MoveForward);
 Input->BindAxis("MoveRight",this,&ASpearmanCharacter::MoveRight);
 Input->BindAxis("Turn",this,&APawn::AddControllerYawInput);
 Input->BindAxis("LookUp",this,&APawn::AddControllerPitchInput);
 Input->BindAxis("TurnRate", this, &ASpearmanCharacter::TurnAtRate);
 Input->BindAxis("LookUpRate", this, &ASpearmanCharacter::LookUpAtRate);
 Input->BindAction("Jump",IE_Pressed,this,&ASpearmanCharacter::TryJump);
 Input->BindAction("Jump",IE_Released,this,&ACharacter::StopJumping).bExecuteWhenPaused = true;
 Input->BindAction("Sprint",IE_Pressed,this,&ASpearmanCharacter::StartSprint);
 Input->BindAction("Sprint",IE_Released,this,&ASpearmanCharacter::StopSprint).bExecuteWhenPaused = true;
 Input->BindAction("RestartMission", IE_Pressed, this, &ASpearmanCharacter::RestartMission).bExecuteWhenPaused = true;
 Input->BindAction("PauseMission", IE_Pressed, this, &ASpearmanCharacter::TogglePause).bExecuteWhenPaused = true;
 Input->BindAction("Punch",IE_Pressed,this,&ASpearmanCharacter::Punch);
 Input->BindAction("Kick",IE_Pressed,this,&ASpearmanCharacter::Kick);
 Input->BindAction("Block",IE_Pressed,this,&ASpearmanCharacter::StartBlock);
 Input->BindAction("Block",IE_Released,this,&ASpearmanCharacter::StopBlock).bExecuteWhenPaused = true;
 Input->BindAction("Dodge",IE_Pressed,this,&ASpearmanCharacter::Dodge);
 Input->BindAction("Interact",IE_Pressed,this,&ASpearmanCharacter::Interact);
}
bool ASpearmanCharacter::CanAct() const {
 return GetWorld() && !Combat.Down() && !UGameplayStatics::IsGamePaused(this);
}
bool ASpearmanCharacter::IsDodging() const {
 return GetWorld() && Combat.Dodging(GetWorld()->GetTimeSeconds());
}
void ASpearmanCharacter::RefreshMoveSpeed() {
 GetCharacterMovement()->MaxWalkSpeed = Combat.Down() ? 0.f : Combat.Blocking ? 160.f : bSprintHeld ? 650.f : 350.f;
}
void ASpearmanCharacter::MoveForward(float Value) {
 if (CanAct() && !IsDodging() && Controller && Value != 0.f)
  AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::X),Value);
}
void ASpearmanCharacter::MoveRight(float Value) {
 if (CanAct() && !IsDodging() && Controller && Value != 0.f)
  AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::Y),Value);
}
void ASpearmanCharacter::StartSprint(){ if(CanAct()){ bSprintHeld=true; RefreshMoveSpeed(); } }
void ASpearmanCharacter::StopSprint(){ bSprintHeld=false; RefreshMoveSpeed(); }
void ASpearmanCharacter::TryJump(){ if(CanAct() && !Combat.Blocking && !IsDodging()) Jump(); }
void ASpearmanCharacter::StartBlock(){
 if(!CanAct() || !GetCharacterMovement()->IsMovingOnGround()) return;
 bBlockHeld=true;
 Combat.SetBlock(true,GetWorld()->GetTimeSeconds());
 StopJumping();
 RefreshMoveSpeed();
}
void ASpearmanCharacter::StopBlock(){ bBlockHeld=false; Combat.Blocking=false; RefreshMoveSpeed(); }
void ASpearmanCharacter::Dodge(){
 if(!CanAct() || !GetCharacterMovement()->IsMovingOnGround()) return;
 if(!Combat.BeginDodge(GetWorld()->GetTimeSeconds())) return;
 StopSprint();
 StopBlock();
 StopJumping();
 FVector Direction = GetLastMovementInputVector().GetSafeNormal2D();
 if(Direction.IsNearlyZero()) Direction = -GetActorForwardVector().GetSafeNormal2D();
 // Use character movement, not teleportation, so walls still block the dodge.
 LaunchCharacter(Direction * 650.f + FVector(0.f,0.f,150.f),true,true);
}
void ASpearmanCharacter::ReceiveGuardStrike(const FVector& AttackerLocation){
 if(!CanAct()) return;
 const bool Facing = FVector::DotProduct(GetActorForwardVector(),(AttackerLocation-GetActorLocation()).GetSafeNormal2D()) >= .25f;
 const int32 Lost = Combat.TakeHit(GetWorld()->GetTimeSeconds(),Facing,15);
 if (Lost > 0 && GEngine)
  GEngine->AddOnScreenDebugMessage(-1,1.5f,FColor::Red,FString::Printf(TEXT("Lance: -%d health"),Lost));
 if(Combat.Down()){
  StopSprint();
  StopJumping();
  GetCharacterMovement()->StopMovementImmediately();
  GetCharacterMovement()->DisableMovement();
 }
}
void ASpearmanCharacter::Interact()
{
 if (!CanAct() || IsDodging() || Combat.Blocking) return;
 ASpearmanObjective* Closest = nullptr;
 float BestDistance = FMath::Square(240.f);
 for (TActorIterator<ASpearmanObjective> It(GetWorld()); It; ++It) {
  const float Distance = FVector::DistSquared(GetActorLocation(), It->GetActorLocation());
  if (Distance < BestDistance && It->CanInteract(this)) {
   BestDistance = Distance;
   Closest = *It;
  }
 }
 if (Closest) Closest->Activate(this);
}
void ASpearmanCharacter::RestartMission()
{
 if (APlayerController* Player = Cast<APlayerController>(Controller)) Player->SetPause(false);
 // Reload the active map, including an authored mission map when one is supplied.
 // Strip the editor's PIE prefix before travel.
 const FString LevelName = UGameplayStatics::GetCurrentLevelName(this, true);
 if (!LevelName.IsEmpty()) UGameplayStatics::OpenLevel(this, FName(*LevelName));
}

void ASpearmanCharacter::Tick(float DeltaSeconds)
{
 Super::Tick(DeltaSeconds);
 const bool bWasBlocking=Combat.Blocking;
 Combat.SetBlock(bBlockHeld && GetCharacterMovement()->IsMovingOnGround(),GetWorld()->GetTimeSeconds());
 if(bWasBlocking!=Combat.Blocking) RefreshMoveSpeed();
 if(Combat.Blocking && Controller) {
  GetCharacterMovement()->bOrientRotationToMovement=false;
  SetActorRotation(FRotator(0,Controller->GetControlRotation().Yaw,0));
 } else {
  GetCharacterMovement()->bOrientRotationToMovement=true;
 }
 const float GroundSpeed = GetCharacterMovement()->IsMovingOnGround() ? GetVelocity().Size2D() : 0.f;
 StridePhase = FMath::Fmod(StridePhase + GroundSpeed * DeltaSeconds * .03f, 2.f * PI);
 const float DesiredSwing = 32.f * FMath::Clamp(GroundSpeed / 650.f, 0.f, 1.f);
 SwingDegrees = FMath::FInterpTo(SwingDegrees, DesiredSwing, DeltaSeconds, 10.f);
 const float Pitch = FMath::Sin(StridePhase) * SwingDegrees;
 LeftHip->SetRelativeRotation(FRotator(Pitch, 0, 0));
 RightHip->SetRelativeRotation(FRotator(-Pitch, 0, 0));
 LeftShoulder->SetRelativeRotation(FRotator(-Pitch, 0, 0));
 RightShoulder->SetRelativeRotation(FRotator(Pitch, 0, 0));
 const float Now = GetWorld()->GetTimeSeconds();
 using Pose = SpearmanCombat::State::Pose;
 if(Combat.Down()) {
  LeftShoulder->SetRelativeRotation(FRotator(0,0,-30.f));
  RightShoulder->SetRelativeRotation(FRotator(0,0,30.f));
 } else if(Combat.Blocking) {
  LeftShoulder->SetRelativeRotation(FRotator(65.f,0,0));
  RightShoulder->SetRelativeRotation(FRotator(65.f,0,0));
 } else if(Now < Combat.PoseUntil) {
  if(Combat.CurrentPose == Pose::RightPunch) RightShoulder->SetRelativeRotation(FRotator(90.f,0,0));
  if(Combat.CurrentPose == Pose::LeftPunch) LeftShoulder->SetRelativeRotation(FRotator(90.f,0,0));
  if(Combat.CurrentPose == Pose::Kick) RightHip->SetRelativeRotation(FRotator(80.f,0,0));
 }
}

void ASpearmanCharacter::TurnAtRate(float Value)
{
 if (GetWorld()) AddControllerYawInput(Value * 90.f * GetWorld()->GetDeltaSeconds());
}

void ASpearmanCharacter::LookUpAtRate(float Value)
{
 if (GetWorld()) AddControllerPitchInput(Value * 90.f * GetWorld()->GetDeltaSeconds());
}

void ASpearmanCharacter::TogglePause()
{
 APlayerController* Player = Cast<APlayerController>(Controller);
 if (!Player) return;
 StopSprint();
 StopBlock();
 StopJumping();
 Player->SetPause(!UGameplayStatics::IsGamePaused(this));
}

void ASpearmanCharacter::Punch(){ Strike(false); }
void ASpearmanCharacter::Kick(){ Strike(true); }
void ASpearmanCharacter::Strike(bool bKick)
{
 if(!CanAct() || !GetCharacterMovement()->IsMovingOnGround()) return;
 const float Now = GetWorld()->GetTimeSeconds();
 if(!Combat.BeginStrike(Now,bKick)) return;
 // Aim toward the camera yaw even when stationary, not the last movement direction.
 if(Controller) SetActorRotation(FRotator(0,Controller->GetControlRotation().Yaw,0));
 const FVector Start = GetActorLocation() + FVector(0.f,0.f,bKick ? 0.f : 35.f);
 const FVector End = Start + GetActorForwardVector() * (bKick ? 180.f : 140.f);
 FHitResult Hit;
 FCollisionQueryParams Query(SCENE_QUERY_STAT(LanceStrike),false,this);
 if(GetWorld()->SweepSingleByChannel(Hit,Start,End,FQuat::Identity,ECC_Visibility,
    FCollisionShape::MakeSphere(bKick ? 25.f : 20.f),Query)) {
  if(ASpearmanGuard* Guard=Cast<ASpearmanGuard>(Hit.GetActor())) Guard->ReceiveStrike(bKick ? 2 : 1);
 }
}
