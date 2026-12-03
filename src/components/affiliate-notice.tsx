import Link from "next/link";

/**
 * Shared affiliate disclosure notice. Kept in one place so the same wording
 * and emphasis appear on the pages that carry partner links.
 */
export default function AffiliateNotice({
  className = "",
}: {
  className?: string;
}) {
  return (
    <aside
      className={`border-l-2 border-accent bg-highlight/40 px-5 py-4 text-sm leading-7 ${className}`}
    >
      <p>
        <span className="mr-2 font-medium uppercase tracking-[0.12em] text-accent">
          Affiliate disclosure
        </span>
        Some outgoing links are affiliate links. If you follow one and sign up
        or purchase, SupportMargin may earn a commission at no extra cost to
        you.
      </p>
      <p className="mt-2 text-muted">
        Commissions do not change our comparison methodology, the modeled
        assumptions, or any figure shown. Read the{" "}
        <Link
          href="/affiliate-disclosure"
          className="underline decoration-line underline-offset-4 hover:text-accent"
        >
          full affiliate disclosure
        </Link>
        .
      </p>
    </aside>
  );
}
