import { ImageResponse } from "next/og";
import { getAllPostSlugs, getPostBySlug } from "@/lib/blog";

export const alt = "SupportMargin research article";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  const title = post?.title ?? "SupportMargin research";
  const tag = post?.tags[0] ?? "Research";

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
          {`Research / ${tag}`}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.15,
            maxWidth: "960px",
          }}
        >
          {title}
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
