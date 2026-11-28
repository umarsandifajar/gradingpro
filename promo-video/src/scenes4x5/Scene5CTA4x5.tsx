import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from "remotion";

export const Scene5CTA4x5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance
  const introSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const ctaSpring = spring({
    frame: frame - 18,
    fps,
    config: { damping: 12, stiffness: 140 },
  });

  // Pulsing glow on CTA button
  const pulse = 1 + 0.05 * Math.sin(frame * 0.22);
  const tapY = 10 * Math.sin(frame * 0.35);

  // Final fade out to black in the last 15 frames
  const finalFade = interpolate(frame, [145, 160], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 50px",
        opacity: finalFade,
        zIndex: 10,
        textAlign: "center",
      }}
    >
      {/* Brand Icon */}
      <div
        style={{
          width: 110,
          height: 110,
          borderRadius: 30,
          background:
            "linear-gradient(135deg, rgba(244,114,182,0.25), rgba(56,189,248,0.25))",
          border: "2px solid rgba(255,255,255,0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 54,
          boxShadow: "0 18px 45px rgba(244,114,182,0.35)",
          opacity: Math.max(0, introSpring),
          transform: `scale(${interpolate(introSpring, [0, 1], [0.6, 1])})`,
          marginBottom: 20,
        }}
      >
        ✨
      </div>

      {/* Main Title */}
      <h1
        style={{
          fontSize: 84,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          lineHeight: 1.05,
          margin: 0,
          background: "linear-gradient(135deg, #ffffff 40%, #f472b6 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          opacity: Math.max(0, introSpring),
        }}
      >
        GRADING PRO
      </h1>

      <p
        style={{
          marginTop: 10,
          fontSize: 28,
          fontWeight: 600,
          letterSpacing: "0.06em",
          color: "#94a3b8",
          opacity: Math.max(0, introSpring),
        }}
      >
        by FajarUmarsandi
      </p>

      {/* Feature Bullet Badges */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 14,
          marginTop: 36,
          marginBottom: 44,
          opacity: Math.max(0, introSpring),
          width: "100%",
          maxWidth: 680,
        }}
      >
        <div
          style={{
            padding: "14px 24px",
            borderRadius: 18,
            background: "rgba(22, 27, 40, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            fontSize: 24,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          <span>⚡</span>
          <span>Editing Foto Kilat Sat Set Tanpa Ribet</span>
        </div>

        <div
          style={{
            padding: "14px 24px",
            borderRadius: 18,
            background: "rgba(22, 27, 40, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            fontSize: 24,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          <span>📱</span>
          <span>Bisa Diakses Langsung di HP &amp; Laptop</span>
        </div>

        <div
          style={{
            padding: "14px 24px",
            borderRadius: 18,
            background: "rgba(22, 27, 40, 0.75)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            fontSize: 24,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          <span>🎞️</span>
          <span>54 Film LUTs + Meitu Beauty Glow + Bokeh</span>
        </div>
      </div>

      {/* Mandatory Prominent CTA Button */}
      <div
        style={{
          position: "relative",
          opacity: Math.max(0, ctaSpring),
          transform: `scale(${pulse * interpolate(ctaSpring, [0, 1], [0.8, 1])})`,
          marginBottom: 36,
        }}
      >
        <div
          style={{
            padding: "24px 58px",
            borderRadius: 9999,
            background: "linear-gradient(135deg, #f472b6, #ec4899)",
            color: "#ffffff",
            fontSize: 34,
            fontWeight: 800,
            letterSpacing: "-0.01em",
            boxShadow:
              "0 20px 50px rgba(244, 114, 182, 0.6), 0 0 35px rgba(236, 72, 153, 0.5)",
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            border: "2px solid rgba(255, 255, 255, 0.35)",
          }}
        >
          <span>Mau linknya ? Klik bio</span>
          <span style={{ fontSize: 36 }}>👉</span>
        </div>

        {/* Pulsing Tap Indicator */}
        <div
          style={{
            position: "absolute",
            bottom: -56,
            left: "50%",
            transform: `translateX(-50%) translateY(${tapY}px)`,
            fontSize: 42,
          }}
        >
          👆
        </div>
      </div>

      {/* Voiceover Editorial Subtitle Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 24px",
          borderRadius: 9999,
          background: "rgba(0, 0, 0, 0.65)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          backdropFilter: "blur(12px)",
          color: "#e2e8f0",
          fontSize: 20,
          fontWeight: 600,
          marginTop: 20,
        }}
      >
        <span>🎙️</span>
        <span>"Mau linknya? Langsung klik bio sekarang ya!"</span>
      </div>
    </div>
  );
};
