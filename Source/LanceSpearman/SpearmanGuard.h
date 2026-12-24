#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "SpearmanGuard.generated.h"
class UStaticMeshComponent;
class UCapsuleComponent;
UCLASS()
class LANCESPEARMAN_API ASpearmanGuard : public AActor {
 GENERATED_BODY()
public:
 ASpearmanGuard();
 void ReceiveStrike(int32 Damage);
 bool IsDefeated() const { return HitsRemaining <= 0; }
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
protected:
 UPROPERTY(VisibleAnywhere) UCapsuleComponent* Collision;
 UPROPERTY(VisibleAnywhere) UStaticMeshComponent* Body;
 UPROPERTY(EditAnywhere,Category="Patrol") float PatrolDistance=500.f;
 UPROPERTY(EditAnywhere,Category="Patrol") float WalkSpeed=120.f;
 UPROPERTY(EditAnywhere,Category="Detection") float DetectionRadius=420.f;
private:
 int32 HitsRemaining = 3;
 FVector Origin;
 bool bGoingOut=true;
 float AlertCooldown=0.f;
 float WindupEndsAt=0.f;
 float NextAttackAt=0.f;
 float StaggerUntil=0.f;
 bool bWindingUp=false;
};
