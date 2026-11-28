import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
  Img,
} from "remotion";

export const Scene3Beauty4x5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance
  const introSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  // Slider animation
  const smoothVal = Math.round(
    interpolate(frame, [15, 80], [10, 65], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const radianceVal = Math.round(
    interpolate(frame, [40, 110], [0, 50], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const activeTone = frame > 45 ? 1 : 0;

  // Outro transition
  const outroOpacity = interpolate(frame, [160, 180], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroScale = interpolate(frame, [160, 180], [1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const skinTones = [
    { name: "Asli", grad: "linear-gradient(135deg, #f7d6bf, #e0b494)" },
    { name: "Porcelain", grad: "linear-gradient(135deg, #fff7ed, #fed7aa)" },
    { name: "Cold Fair", grad: "linear-gradient(135deg, #eff6ff, #fbcfe8)" },
    { name: "Peach Milk", grad: "linear-gradient(135deg, #fed7aa, #fda4af)" },
    { name: "Golden", grad: "linear-gradient(135deg, #fef08a, #f59e0b)" },
    { name: "Rosy", grad: "linear-gradient(135deg, #fce7f3, #fb7185)" },
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "60px 50px 50px",
        opacity: outroOpacity,
        transform: `scale(${outroScale})`,
        zIndex: 10,
      }}
    >
      {/* Category Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 22px",
          borderRadius: 9999,
          background: "rgba(244, 114, 182, 0.15)",
          border: "1px solid rgba(244, 114, 182, 0.35)",
          backdropFilter: "blur(16px)",
          opacity: Math.max(0, introSpring),
        }}
      >
        <span style={{ fontSize: 18 }}>✨</span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#f472b6",
          }}
        >
          MEITU PORTRAIT RETOUCH &amp; RADIANCE
        </span>
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <h2
          style={{
            fontSize: 68,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            lineHeight: 1.1,
            margin: 0,
            background: "linear-gradient(135deg, #ffffff 40%, #f472b6 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            opacity: Math.max(0, introSpring),
          }}
        >
          Pori Halus &amp; Kilau Kaca
        </h2>
        <p
          style={{
            marginTop: 8,
            fontSize: 26,
            fontWeight: 600,
            color: "#cbd5e1",
            opacity: Math.max(0, introSpring),
          }}
        >
          Glass skin effect natural dengan 6 palet tone warna kulit
        </p>
      </div>

      {/* Retouch Showcase Card */}
      <div
        style={{
          width: 820,
          height: 680,
          borderRadius: 30,
          background: "#111420",
          border: "2px solid rgba(255, 255, 255, 0.15)",
          boxShadow:
            "0 24px 60px rgba(0, 0, 0, 0.8), 0 0 50px rgba(244, 114, 182, 0.2)",
          overflow: "hidden",
          position: "relative",
          opacity: Math.max(0, introSpring),
        }}
      >
        <Img
          src={staticFile("images/portrait_editorial.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: `brightness(${1 + radianceVal * 0.0015}) contrast(${1.02})`,
          }}
        />

        {/* Floating Retouch Controls HUD */}
        <div
          style={{
            position: "absolute",
            bottom: 20,
            left: 24,
            right: 24,
            background: "rgba(9, 10, 15, 0.9)",
            backdropFilter: "blur(24px)",
            borderRadius: 20,
            border: "1px solid rgba(255, 255, 255, 0.16)",
            padding: "16px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {/* Slider 1: Skin Smoothing */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 18,
                fontWeight: 700,
                color: "#cbd5e1",
                marginBottom: 6,
              }}
            >
              <span>🌸 Skin Smoothing (Pori Halus)</span>
              <span style={{ color: "#f472b6", fontFamily: "monospace" }}>
                {smoothVal}%
              </span>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 4,
                background: "rgba(255,255,255,0.12)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${smoothVal}%`,
                  background: "linear-gradient(90deg, #f472b6, #ec4899)",
                  borderRadius: 4,
                }}
              />
            </div>
          </div>

          {/* Slider 2: Skin Radiance */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 18,
                fontWeight: 700,
                color: "#cbd5e1",
                marginBottom: 6,
              }}
            >
              <span>✨ Skin Radiance (Kilau Kaca)</span>
              <span style={{ color: "#38bdf8", fontFamily: "monospace" }}>
                {radianceVal}%
              </span>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 4,
                background: "rgba(255,255,255,0.12)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${radianceVal}%`,
                  background: "linear-gradient(90deg, #38bdf8, #818cf8)",
                  borderRadius: 4,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Skin Tone Swatches Palette */}
      <div
        style={{
          display: "flex",
          gap: 16,
          opacity: Math.max(0, introSpring),
        }}
      >
        {skinTones.map((st, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: st.grad,
                border:
                  activeTone === i
                    ? "3px solid #f472b6"
                    : "1px solid rgba(255,255,255,0.2)",
                transform: activeTone === i ? "scale(1.18)" : "scale(1)",
                boxShadow:
                  activeTone === i
                    ? "0 0 14px rgba(244,114,182,0.6)"
                    : "0 2px 6px rgba(0,0,0,0.4)",
              }}
            />
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: activeTone === i ? "#ffffff" : "#64748b",
              }}
            >
              {st.name}
            </span>
          </div>
        ))}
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
          opacity: Math.max(0, introSpring),
        }}
      >
        <span>🎙️</span>
        <span>"Meitu retouch: kulit halus pori tersamarkan, plus kilau kaca natural."</span>
      </div>
    </div>
  );
};
