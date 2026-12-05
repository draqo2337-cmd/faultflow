import { ImageResponse } from "next/og";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export function makeSocialImage({
  title,
  description,
  eyebrow = "Source-aware appliance guidance",
}: {
  title: string;
  description: string;
  eyebrow?: string;
}): ImageResponse {
  const displayTitle = title.length > 92 ? `${title.slice(0, 89).trimEnd()}…` : title;
  const displayDescription = description.length > 190
    ? `${description.slice(0, 187).trimEnd()}…`
    : description;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b1220 0%, #10203a 55%, #16305a 100%)",
          color: "#e6edf7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              fontWeight: 700,
            }}
          >
            F
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>FaultFlow</div>
            <div style={{ marginTop: 3, fontSize: 17, color: "#a8b6ca" }}>{eyebrow}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: displayTitle.length > 64 ? 48 : 58,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              maxWidth: 1050,
            }}
          >
            {displayTitle}
          </div>
          <div style={{ fontSize: 25, color: "#cbd5e1", maxWidth: 1020, lineHeight: 1.35 }}>
            {displayDescription}
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, fontSize: 18, color: "#cbd5e1" }}>
          <span>Source-cited</span>
          <span aria-hidden="true">·</span>
          <span>Safety-aware</span>
          <span aria-hidden="true">·</span>
          <span>Transparent</span>
        </div>
      </div>
    ),
    SOCIAL_IMAGE_SIZE,
  );
}
