import { affiliateKeys, affiliateLinks } from "@/config/affiliates";

/**
 * Optional Umami analytics, scaffolded ahead of the account being created.
 *
 * Server component: renders nothing and ships no client JavaScript unless
 * both NEXT_PUBLIC_UMAMI_SRC and NEXT_PUBLIC_UMAMI_ID are set at build time,
 * so the site behaves exactly as before until the variables are configured
 * (e.g. in Netlify).
 *
 * When enabled it emits the standard Umami embed script plus a small inline
 * vanilla-JS listener that reports outbound affiliate clicks: any anchor
 * whose rel contains "sponsored" is reported as an `affiliate_click` event
 * with the vendor key (from the link's data-vendor attribute, or derived by
 * matching the href host against the affiliate registry) and the sub_id
 * parameter, when present. The host -> vendor map is baked into the inline
 * script at render time from the same registry.
 */

const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC;
const umamiId = process.env.NEXT_PUBLIC_UMAMI_ID;
const enabled = Boolean(umamiSrc && umamiId);

function hostVendorMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const key of affiliateKeys) {
    const base = affiliateLinks[key].href;
    if (!base) continue;
    try {
      map[new URL(base).hostname] = key;
    } catch {
      // Not an absolute URL; nothing to derive.
    }
  }
  return map;
}

function clickTrackingScript(): string {
  const map = JSON.stringify(hostVendorMap());
  return `(function () {
  var hostVendor = ${map};
  document.addEventListener("click", function (event) {
    var target = event.target;
    var anchor = target && target.closest ? target.closest("a") : null;
    if (!anchor) return;
    var rel = anchor.getAttribute("rel") || "";
    if (rel.split(/\\s+/).indexOf("sponsored") === -1) return;
    var href = anchor.getAttribute("href") || "";
    var data = {};
    var vendor = anchor.getAttribute("data-vendor");
    if (!vendor) {
      try { vendor = hostVendor[new URL(href).hostname]; } catch (e) { /* ignore */ }
    }
    if (vendor) data.vendor = vendor;
    try {
      var subId = new URL(href).searchParams.get("sub_id");
      if (subId) data.sub_id = subId;
    } catch (e) { /* Relative or malformed href; report without a sub_id. */ }
    if (window.umami && window.umami.track) {
      window.umami.track("affiliate_click", Object.keys(data).length > 0 ? data : undefined);
    }
  });
})();`;
}

export default function UmamiAnalytics() {
  if (!enabled) return null;

  return (
    <>
      <script async src={umamiSrc} data-website-id={umamiId} />
      <script dangerouslySetInnerHTML={{ __html: clickTrackingScript() }} />
    </>
  );
}
