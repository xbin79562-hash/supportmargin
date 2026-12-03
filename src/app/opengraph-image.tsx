import { ImageResponse } from "next/og";
import pricingCatalog from "@/data/pricing-catalog.json";

export const alt =
  "SupportMargin — Independent e-commerce support research";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const toolCount = Object.keys(pricingCatalog.products).length;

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
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: "0.02em",
          }}
        >
          SupportMargin<span style={{ color: "#8c4128" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.12,
              maxWidth: "900px",
            }}
          >
            Independent e-commerce support research
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 30,
              lineHeight: 1.4,
              color: "#6b675f",
              maxWidth: "860px",
            }}
          >
            {`Modeled cost comparisons for ${toolCount} support tools, built on public pricing verified ${pricingCatalog.verifiedAt}.`}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            borderTop: "2px solid #dedbd3",
            paddingTop: 24,
            fontSize: 24,
            color: "#8c4128",
            textTransform: "uppercase",
            letterSpacing: "0.14em",
          }}
        >
          Method in the open
        </div>
      </div>
    ),
    { ...size },
  );
}
