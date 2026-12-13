import Link from "next/link";

// Original CBAY mark: a rounded tag with a bright "C" cut-out and a bold lowercase wordmark.
export function Logo({ size = 36, href = "/" }: { size?: number; href?: string | null }) {
  const mark = (
    <span className="inline-flex items-center gap-2 select-none" aria-label="CBAY">
      <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="11" fill="var(--cb-teal)" />
        <path d="M26 14.5a8.5 8.5 0 1 0 0 11" fill="none" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="29.5" cy="10.5" r="3.4" fill="var(--cb-amber)" />
      </svg>
      <span style={{ fontSize: size * 0.8, lineHeight: 1 }} className="font-extrabold tracking-tight text-ink">
        c<span className="text-teal">bay</span>
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="no-underline">
      {mark}
    </Link>
  ) : (
    mark
  );
}
