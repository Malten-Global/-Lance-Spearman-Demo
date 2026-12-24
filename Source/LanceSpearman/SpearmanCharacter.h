#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "SpearmanCombatRules.h"
#include "SpearmanCharacter.generated.h"
class USceneComponent;
class USpringArmComponent; class UCameraComponent;
UCLASS()
class LANCESPEARMAN_API ASpearmanCharacter : public ACharacter {
 GENERATED_BODY()
public:
 ASpearmanCharacter();
 virtual void SetupPlayerInputComponent(UInputComponent* InputComponent) override;
 void MoveForward(float Value); void MoveRight(float Value);
 void StartSprint(); void StopSprint(); void Interact();
 void RestartMission();
 void TogglePause();
 void Punch();
 void Kick();
 void StartBlock();
 void StopBlock();
 void Dodge();
 void ReceiveGuardStrike(const FVector& AttackerLocation);
 int32 GetHealth() const { return Combat.Health; }
 bool IsDown() const { return Combat.Down(); }
 bool IsBlocking() const { return Combat.Blocking; }
 bool IsDodging() const;
 void TryJump();
 void TurnAtRate(float Value);
 void LookUpAtRate(float Value);
 virtual void Tick(float DeltaSeconds) override;
protected:
 UPROPERTY(VisibleAnywhere) USpringArmComponent* CameraBoom;
 UPROPERTY(VisibleAnywhere) UCameraComponent* FollowCamera;
private:
 UPROPERTY() USceneComponent* LeftHip;
 UPROPERTY() USceneComponent* RightHip;
 UPROPERTY() USceneComponent* LeftShoulder;
 UPROPERTY() USceneComponent* RightShoulder;
 void Strike(bool bKick);
 void RefreshMoveSpeed();
 bool CanAct() const;
 bool bSprintHeld = false;
 bool bBlockHeld = false;
 SpearmanCombat::State Combat;
 float StridePhase = 0.f;
 float SwingDegrees = 0.f;
};
