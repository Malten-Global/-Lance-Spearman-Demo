#pragma once

// Only the math used by these handlers. No engine transforms or physical motion.
#include <algorithm>
#include <cmath>

constexpr float PI = 3.14159265358979323846f;
enum class EAxis { X, Y };

struct FRotator {
    float Pitch, Yaw, Roll;
    FRotator(float p = 0, float y = 0, float r = 0) : Pitch(p), Yaw(y), Roll(r) {}
    static const FRotator ZeroRotator;
};
inline const FRotator FRotator::ZeroRotator{};

struct FVector {
    float x, y, z;
    FVector(float a = 0) : x(a), y(a), z(a) {}
    FVector(double a, double b, double c)
        : x(static_cast<float>(a)), y(static_cast<float>(b)), z(static_cast<float>(c)) {}

    FVector operator+(FVector b) const { return {x + b.x, y + b.y, z + b.z}; }
    FVector operator-(FVector b) const { return {x - b.x, y - b.y, z - b.z}; }
    FVector operator-() const { return {-x, -y, -z}; }
    FVector operator*(float v) const { return {x * v, y * v, z * v}; }
    static float DotProduct(FVector a, FVector b) {
        return a.x * b.x + a.y * b.y + a.z * b.z;
    }
    static float DistSquared(FVector a, FVector b) { return DotProduct(a - b, a - b); }
    static float Dist(FVector a, FVector b) { return std::sqrt(DistSquared(a, b)); }
    static float DistSquared2D(FVector a, FVector b) {
        return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
    }
    static float Dist2D(FVector a, FVector b) { return std::sqrt(DistSquared2D(a, b)); }
    float Size2D() const { return std::hypot(x, y); }
    bool IsNearlyZero() const { return Size2D() < 0.0001f && std::abs(z) < 0.0001f; }
    FVector GetSafeNormal2D() const {
        float size = Size2D();
        return size > 0.0001f ? FVector(x / size, y / size, 0) : FVector{};
    }
    FRotator Rotation() const { return {0, std::atan2(y, x) * 180 / PI, 0}; }
};

struct FRotationMatrix {
    FRotator r;
    explicit FRotationMatrix(FRotator x) : r(x) {}
    FVector GetUnitAxis(EAxis a) const {
        float t = (r.Yaw + (a == EAxis::X ? 0 : 90)) * PI / 180;
        return {std::cos(t), std::sin(t), 0};
    }
};

namespace FMath {
template<typename T> T Max(T a, T b) { return std::max(a, b); }
inline float Square(float n) { return n * n; }
inline float Sin(float x) { return std::sin(x); }
inline float Clamp(float v, float lo, float hi) { return std::clamp(v, lo, hi); }
inline float FInterpTo(float a, float b, float t, float speed) {
    return a + (b - a) * Clamp(t * speed, 0, 1);
}
inline float Fmod(float a, float b) { return std::fmod(a, b); }
inline FVector VInterpConstantTo(FVector a, FVector b, float dt, float speed) {
    float size = FVector::Dist(a, b);
    return size <= dt * speed ? b : a + (b - a) * (dt * speed / size);
}
} // namespace FMath
