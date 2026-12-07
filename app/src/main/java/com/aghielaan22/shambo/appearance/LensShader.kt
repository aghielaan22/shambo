package com.aghielaan22.shambo.appearance

import android.graphics.BitmapShader
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import android.util.Log
import androidx.annotation.RequiresApi

internal enum class LensMode(val label: String) {
    OPTICAL("Optical glass"),
    COMPATIBLE("Compatible glass")
}

internal fun deviceLensMode(hardwareAccelerated: Boolean): LensMode =
    if (Build.VERSION.SDK_INT >= 33 && hardwareAccelerated && runtimeLensReady) LensMode.OPTICAL
    else LensMode.COMPATIBLE

private val runtimeLensReady by lazy {
    if (Build.VERSION.SDK_INT < 33) false
    else runCatching { RuntimeShader(lensProgram) }.isSuccess
}

@RequiresApi(33)
internal class OpticalLens private constructor() {
    private val program = RuntimeShader(lensProgram)
    val shader: Shader get() = program

    fun configure(width: Float, height: Float, radius: Float, density: Float, settings: GlassSettings) {
        program.setFloatUniform("panelSize", width, height)
        program.setFloatUniform("radius", radius)
        program.setFloatUniform("depth", density * (4f + settings.lensDepth * 26f))
        program.setFloatUniform("bend", density * 34f * settings.refraction)
        program.setFloatUniform("splitColor", density * 9f * settings.dispersion)
        program.setFloatUniform("frost", density * 12f * settings.blur)
    }

    fun setBackdrop(source: BitmapShader) {
        program.setInputShader("backdrop", source)
    }

    companion object {
        fun create(): OpticalLens? = try {
            OpticalLens()
        } catch (error: RuntimeException) {
            Log.w("ShamboGlass", "Using compatible glass after shader creation failed", error)
            null
        }
    }
}

private const val lensProgram = """
uniform shader backdrop;
uniform float2 panelSize;
uniform float radius;
uniform float depth;
uniform float bend;
uniform float splitColor;
uniform float frost;

float2 edgeNormal(float2 v, float2 d) {
    float2 axis = d.x > d.y ? float2(1.0, 0.0) : float2(0.0, 1.0);
    float2 corner = max(d, float2(0.0));
    float lengthSquared = dot(corner, corner);
    return sign(v) * (lengthSquared > 0.0001 ? corner * inversesqrt(lengthSquared) : axis);
}

half4 main(float2 point) {
    float2 halfSize = panelSize * 0.5;
    float r = min(radius, min(halfSize.x, halfSize.y));
    float2 center = point - halfSize;
    float2 d = abs(center) - (halfSize - r);
    float distance = length(max(d, float2(0.0))) + min(max(d.x, d.y), 0.0) - r;
    float edge = 1.0 - smoothstep(0.0, depth, abs(distance));
    float2 normal = edgeNormal(center, d);
    float2 sampleAt = point - normal * bend * edge * edge;
    half4 result = backdrop.eval(sampleAt);
    if (frost > 0.01) {
        float2 dx = float2(frost, 0.0);
        float2 dy = float2(0.0, frost);
        result = result * 0.22 + (backdrop.eval(sampleAt + dx) + backdrop.eval(sampleAt - dx)
            + backdrop.eval(sampleAt + dy) + backdrop.eval(sampleAt - dy)) * 0.12
            + (backdrop.eval(sampleAt + dx + dy) + backdrop.eval(sampleAt - dx + dy)
            + backdrop.eval(sampleAt + dx - dy) + backdrop.eval(sampleAt - dx - dy)) * 0.075;
    }
    if (splitColor > 0.01) {
        float2 spectrum = normal * splitColor * edge;
        half4 red = backdrop.eval(sampleAt + spectrum);
        half4 blue = backdrop.eval(sampleAt - spectrum);
        result.r = mix(result.r, red.r, half(edge * 0.82));
        result.b = mix(result.b, blue.b, half(edge * 0.82));
    }
    return result;
}
"""
