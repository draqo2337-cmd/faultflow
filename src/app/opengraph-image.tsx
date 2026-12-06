import { ImageResponse } from "next/og";

export const alt = "FaultFlow — source-cited appliance diagnostics across eight categories";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #0b1220 0%, #10203a 55%, #16305a 100%)",
          color: "#e6edf7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            F
          </div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>FaultFlow</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 68,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 900,
            }}
          >
            <div>Diagnose the fault.</div>
            <div>Decide with confidence.</div>
          </div>
          <div style={{ fontSize: 28, color: "#a8b6ca", maxWidth: 900, lineHeight: 1.4 }}>
            Source-cited diagnostics for washers, dishwashers, refrigerators, dryers, ovens, microwaves,
            air conditioners, and small appliances — with safety gates and honest community data.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {["Safety gates", "Source citations", "Fix vs Replace"].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 999,
                border: "1px solid #334155",
                background: "rgba(255,255,255,0.04)",
                fontSize: 24,
                color: "#cbd5e1",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
