#pragma once

// Stand-ins for a single test translation unit. Never add to an Unreal include path.
#include "MockMath.hpp"
#include <cstdio>
#include <functional>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

using int32 = int;
using FName = std::string;
#define GENERATED_BODY()
#define UCLASS()
#define UPROPERTY(...)
#define LANCESPEARMAN_API
#define TEXT(x) x
#define SCENE_QUERY_STAT(x) #x

struct FString {
    std::string s;
    bool IsEmpty() const { return s.empty(); }
    const char* operator*() const { return s.c_str(); }
    static std::string Printf(const char* fmt, int n) {
        char buf[128];
        std::snprintf(buf, sizeof(buf), fmt, n);
        return buf;
    }
};

enum { IE_Pressed, IE_Released, ECC_Visibility, ECC_Pawn, ECC_Camera, ECR_Block, ECR_Ignore };
enum class ECollisionEnabled { NoCollision, QueryAndPhysics };
enum class EComponentMobility { Movable };
struct FColor { enum { Yellow, Red, Green }; };
struct Engine {
    std::string last;
    void AddOnScreenDebugMessage(int, float, int, std::string s) { last = s; }
};
inline Engine engine;
inline Engine* GEngine = &engine;

struct FQuat { enum { Identity }; };
struct FCollisionShape {
    float radius, height;
    static FCollisionShape MakeSphere(float r) { return {r, 0}; }
    static FCollisionShape MakeCapsule(float r, float h) { return {r, h}; }
};

struct AActor;
struct FCollisionQueryParams {
    std::string tag;
    const AActor* ignore;
    const AActor* ignore2 = nullptr;
    FCollisionQueryParams(std::string label, bool, const AActor* a) : tag(label), ignore(a) {}
    void AddIgnoredActor(const AActor* a) { ignore2 = a; }
};
struct FHitResult {
    AActor* actor = nullptr;
    AActor* GetActor() const { return actor; }
};

// The test chooses the hit response. Check the request's geometry independently.
struct UWorld {
    float now = 0, dt = 1.f / 60;
    bool paused = false, occluded = false;
    AActor* player = nullptr;
    std::vector<AActor*> actors;
    AActor* sweepResult = nullptr;
    std::string current = "Market", requested;

    struct Sweep {
        FVector start, end;
        int channel;
        FCollisionShape shape;
        FCollisionQueryParams q;
    };
    std::vector<Sweep> sweeps;
    float GetTimeSeconds() const { return now; }
    float GetDeltaSeconds() const { return dt; }
    bool LineTraceSingleByChannel(FHitResult&, FVector, FVector, int,
                                  const FCollisionQueryParams&) const {
        return occluded;
    }
    bool SweepSingleByChannel(FHitResult& hit, FVector s, FVector e, int, int ch,
                              FCollisionShape shape, FCollisionQueryParams q) {
        sweeps.push_back({s, e, ch, shape, q});
        hit.actor = sweepResult;
        return hit.actor != nullptr;
    }
};

struct UStaticMesh {};
namespace ConstructorHelpers {
template<typename T> struct FObjectFinder {
    T object;
    T* Object = &object;
    explicit FObjectFinder(std::string) {}
    bool Succeeded() const { return true; }
};
}

class USceneComponent {
public:
    FRotator rot;
    FVector pos;
    bool visible = true;
    virtual ~USceneComponent() = default;
    void SetupAttachment(USceneComponent*) {}
    void SetRelativeRotation(FRotator r) { rot = r; }
    void SetRelativeLocation(FVector p) { pos = p; }
    void SetRelativeScale3D(FVector) {}
    void SetStaticMesh(UStaticMesh*) {}
    void SetCollisionEnabled(ECollisionEnabled) {}
    void SetGenerateOverlapEvents(bool) {}
    void SetCanEverAffectNavigation(bool) {}
    void SetMobility(EComponentMobility) {}
    void SetWorldScale3D(FVector) {}
    void SetVisibility(bool b) { visible = b; }
};
class UCapsuleComponent : public USceneComponent {
public:
    float r = 0, h = 0;
    void InitCapsuleSize(float a, float b) { r = a; h = b; }
    void SetCollisionObjectType(int) {}
    void SetCollisionResponseToAllChannels(int) {}
    void SetCollisionResponseToChannel(int, int) {}
    float GetScaledCapsuleRadius() const { return r; }
    float GetScaledCapsuleHalfHeight() const { return h; }
};
class UStaticMeshComponent : public USceneComponent {};
class UCameraComponent : public USceneComponent {
public:
    bool bUsePawnControlRotation = false;
};
class USpringArmComponent : public USceneComponent {
public:
    bool bUsePawnControlRotation = false;
    float TargetArmLength = 0;
};

struct AActor {
    using Super = AActor;
    struct { bool bCanEverTick = false; } PrimaryActorTick;
    USceneComponent* RootComponent = nullptr;
    std::map<std::string, std::unique_ptr<USceneComponent>> pieces;
    UWorld* world = nullptr;
    FVector pos;
    FRotator rot;
    bool collision = true, ticking = true;

    virtual ~AActor() = default;
    virtual void BeginPlay() {}
    virtual void Tick(float) {}
    template<typename T> T* CreateDefaultSubobject(FName name) {
        auto component = std::make_unique<T>();
        auto* ptr = component.get();
        pieces[name] = std::move(component);
        return ptr;
    }
    void SetRootComponent(USceneComponent* x) { RootComponent = x; }
    UWorld* GetWorld() const { return world; }
    void SetActorLocation(FVector p) { pos = p; }
    FVector GetActorLocation() const { return pos; }
    void SetActorRotation(FRotator r) { rot = r; }
    FVector GetActorForwardVector() const { return FRotationMatrix(rot).GetUnitAxis(EAxis::X); }
    void SetActorEnableCollision(bool b) { collision = b; }
    void SetActorTickEnabled(bool b) { ticking = b; }
};
template<typename T, typename U> T* Cast(U* obj) { return dynamic_cast<T*>(obj); }
inline bool IsValid(const AActor* a) { return a != nullptr; }

struct APlayerController : AActor {
    FRotator GetControlRotation() const { return rot; }
    void SetPause(bool b) { world->paused = b; }
};

// Record callbacks as registered by the project's input setup.
struct UInputComponent {
    struct Binding {
        std::function<void()> f;
        bool bExecuteWhenPaused = false;
    };
    std::map<std::pair<std::string, int>, Binding> actions;
    std::map<std::string, std::function<void(float)>> axes;
    template<class T, class U>
    Binding& BindAction(std::string n, int mode, T* p, void (U::*fn)()) {
        auto& b = actions[{n, mode}];
        b.f = [=] { (p->*fn)(); };
        return b;
    }
    template<class T, class U>
    void BindAxis(std::string n, T* p, void (U::*fn)(float)) {
        axes[n] = [=](float x) { (p->*fn)(x); };
    }
};
struct APawn : AActor {
    APlayerController* Controller = nullptr;
    float yaw = 0, pitch = 0;
    void AddControllerYawInput(float x) { yaw += x; }
    void AddControllerPitchInput(float x) { pitch += x; }
};
struct Movement {
    float MaxWalkSpeed = 0;
    bool ground = true, disabled = false, stopped = false, bOrientRotationToMovement = false;
    FRotator RotationRate;
    bool IsMovingOnGround() const { return ground; }
    void StopMovementImmediately() { stopped = true; }
    void DisableMovement() { disabled = true; }
};
struct ACharacter : APawn {
    using Super = ACharacter;
    Movement movement;
    bool bUseControllerRotationYaw = true, jumping = false;
    FVector last, launch;
    int launches = 0, moves = 0;
    Movement* GetCharacterMovement() { return &movement; }
    void Jump() { jumping = true; }
    void StopJumping() { jumping = false; }
    void LaunchCharacter(FVector v, bool, bool) { launch = v; ++launches; }
    void AddMovementInput(FVector dir, float scale) { last = dir * scale; ++moves; }
    FVector GetLastMovementInputVector() const { return last; }
    FVector GetVelocity() const { return {}; }
    virtual void SetupPlayerInputComponent(UInputComponent*) {}
};

namespace UGameplayStatics {
inline bool IsGamePaused(const AActor* a) { return a->world->paused; }
inline AActor* GetPlayerCharacter(AActor* a, int) { return a->world->player; }
inline FString GetCurrentLevelName(AActor* a, bool) { return {a->world->current}; }
inline void OpenLevel(AActor* a, FName n) { a->world->requested = n; }
}

template<typename T> struct TActorIterator {
    std::vector<T*> objs;
    std::size_t i = 0;
    explicit TActorIterator(UWorld* w) {
        for (auto* a : w->actors) {
            if (auto* p = Cast<T>(a)) objs.push_back(p);
        }
    }
    explicit operator bool() const { return i < objs.size(); }
    void operator++() { ++i; }
    T* operator->() const { return objs[i]; }
    T* operator*() const { return objs[i]; }
};
