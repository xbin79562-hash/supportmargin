import { ImageResponse } from "next/og";

export const alt = "Gorgias vs Zipchat AI | SupportMargin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f7f6f2",
          color: "#1a1917",
          padding: "72px 80px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 26,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.16em",
            color: "#8c4128",
          }}
        >
          Head-to-head / Gorgias vs Zipchat AI
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 72,
              fontWeight: 700,
              lineHeight: 1.1,
              maxWidth: "920px",
            }}
          >
            Gorgias vs Zipchat AI
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 30,
              lineHeight: 1.4,
              color: "#6b675f",
              maxWidth: "880px",
            }}
          >
            A full helpdesk with usage meters against an AI reply layer
            billed in tiers — and why they are not substitutes.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            borderTop: "2px solid #dedbd3",
            paddingTop: 24,
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          SupportMargin<span style={{ color: "#8c4128" }}>.</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
