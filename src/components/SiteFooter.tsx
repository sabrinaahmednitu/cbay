import Link from "next/link";

const LINKS = ["About CBAY", "Announcements", "Community", "Security Center", "Resolution Center", "Seller Information Center", "Policies", "Affiliates", "Help & Contact", "Site Map"];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-sand">
      <div className="mx-auto max-w-[1180px] px-4 py-8">
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
          {LINKS.map((l) => (
            <Link key={l} href="/" className="text-muted no-underline hover:text-teal hover:underline">{l}</Link>
          ))}
        </nav>
        <p className="mt-6 text-[12px] text-muted">
          Copyright &copy; {new Date().getFullYear()} CBAY. All Rights Reserved. Accessibility, User Agreement, Privacy, Cookies and Ad Choice.
        </p>
      </div>
    </footer>
  );
}
