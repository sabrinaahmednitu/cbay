import Link from "next/link";
import { Bell, ShoppingCart, Search } from "lucide-react";
import { Logo } from "./Logo";

const CATEGORIES = ["All Categories", "Sporting Goods", "Electronics", "Home & Garden", "Fashion", "Collectibles", "Motors"];

export function SiteHeader({ breadcrumb }: { breadcrumb?: string[] }) {
  return (
    <header className="border-b border-line bg-white">
      {/* top utility bar */}
      <div className="border-b border-line bg-sand text-[13px]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-4 py-1.5">
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Hi! <Link href="/admin/login">Sign in</Link> or <Link href="/admin/login">register</Link>
            </span>
            <Link href="/" className="text-ink no-underline hover:underline">Daily Deals</Link>
            <Link href="/" className="text-ink no-underline hover:underline">Sell</Link>
            <Link href="/" className="text-ink no-underline hover:underline">Help &amp; Contact</Link>
          </nav>
          <div className="flex items-center gap-4 text-ink">
            <span className="hidden sm:inline">My CBAY</span>
            <Bell size={18} aria-label="Notifications" />
            <ShoppingCart size={18} aria-label="Cart" />
          </div>
        </div>
      </div>

      {/* logo + search */}
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-3 px-4 py-4">
        <Logo size={40} />
        <div className="hidden text-[13px] leading-tight text-muted md:block">
          Shop by<br />category
        </div>
        <form action="/" method="get" className="order-last flex min-w-0 basis-full items-stretch md:order-none md:flex-1 md:basis-0" role="search">
          <div className="flex h-11 w-full overflow-hidden rounded-full border-2 border-teal bg-white">
            <label className="sr-only" htmlFor="q">Search for anything</label>
            <span className="flex items-center pl-4 text-muted"><Search size={18} /></span>
            <input id="q" name="q" placeholder="Search for anything" className="min-w-0 flex-1 bg-transparent px-3 outline-none" />
            <label className="sr-only" htmlFor="cat">Category</label>
            <select id="cat" name="cat" className="hidden border-l border-line bg-sand px-2 text-[13px] sm:block">
              {CATEGORIES.map((c) => (<option key={c}>{c}</option>))}
            </select>
            <button type="submit" className="bg-teal px-6 font-bold text-white hover:bg-teal-dark">Search</button>
          </div>
        </form>
        <Link href="/" className="hidden text-[13px] text-muted no-underline hover:underline lg:block">Advanced</Link>
      </div>

      {breadcrumb && breadcrumb.length > 0 && (
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-2 px-4 pb-3 text-[12px] text-muted">
          <Link href="/" className="rounded border border-line px-2 py-0.5 text-ink no-underline">&lsaquo;</Link>
          <Link href="/">Back to search results</Link>
          <span>|</span>
          <span>Listed in category:</span>
          {breadcrumb.map((c, i) => (
            <span key={c} className="flex items-center gap-2">
              <Link href="/">{c}</Link>
              {i < breadcrumb.length - 1 && <span>&gt;</span>}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
