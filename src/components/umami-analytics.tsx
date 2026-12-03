"use client";

import { useEffect } from "react";
import Script from "next/script";
import { affiliateKeys, affiliateLinks } from "@/config/affiliates";

/**
 * Optional Umami analytics, scaffolded ahead of the account being created.
 *
 * Renders nothing and registers no listeners unless both NEXT_PUBLIC_UMAMI_SRC
 * and NEXT_PUBLIC_UMAMI_ID are set at build time, so the site behaves exactly
 * as before until the variables are configured (e.g. in Netlify).
 *
 * When enabled it also reports outbound affiliate clicks: any anchor whose
 * rel contains "sponsored" is reported as an `affiliate_click` event with the
 * vendor key (from the link's data-vendor attribute, or derived by matching
 * the href host against the affiliate registry) and the sub_id parameter,
 * when present.
 */

declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: Record<string, string>) => void;
    };
  }
}

const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC;
const umamiId = process.env.NEXT_PUBLIC_UMAMI_ID;
const enabled = Boolean(umamiSrc && umamiId);

function vendorKeyForHref(href: string): string | undefined {
  try {
    const host = new URL(href).hostname;
    for (const key of affiliateKeys) {
      const base = affiliateLinks[key].href;
      if (base && new URL(base).hostname === host) return key;
    }
  } catch {
    // Not an absolute URL; nothing to derive.
  }
  return undefined;
}

export default function UmamiAnalytics() {
  useEffect(() => {
    if (!enabled) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;

      const rel = anchor.getAttribute("rel") ?? "";
      if (!rel.split(/\s+/).includes("sponsored")) return;

      const href = anchor.getAttribute("href") ?? "";
      const data: Record<string, string> = {};

      const vendor =
        anchor.getAttribute("data-vendor") ?? vendorKeyForHref(href);
      if (vendor) data.vendor = vendor;

      try {
        const subId = new URL(href).searchParams.get("sub_id");
        if (subId) data.sub_id = subId;
      } catch {
        // Relative or malformed href; report without a sub_id.
      }

      window.umami?.track(
        "affiliate_click",
        Object.keys(data).length > 0 ? data : undefined,
      );
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!enabled) return null;

  return (
    <Script
      src={umamiSrc}
      data-website-id={umamiId}
      strategy="afterInteractive"
    />
  );
}
