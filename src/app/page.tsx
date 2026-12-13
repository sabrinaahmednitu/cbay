import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { listProducts } from "@/lib/products";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await listProducts(q).catch(() => []);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8">
        <h1 className="mb-5 text-[22px] font-extrabold">{q ? `Results for “${q}”` : "Fresh listings"}</h1>
        {products.length === 0 ? (
          <p className="text-muted">No items found. Run <code>npm run seed</code> to add a sample listing, or add one in the admin dashboard.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.id} className="card overflow-hidden">
                <Link href={`/item/${p.slug}`} className="block text-ink no-underline">
                  <div className="aspect-[4/3] bg-sand">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="p-3">
                    <h2 className="line-clamp-2 font-bold">{p.title}</h2>
                    <p className="mt-1 text-[16px] font-extrabold text-teal">{formatMoney(p.priceCents, p.currency)}</p>
                    <p className="text-[12px] text-muted">{p.condition} · {p.shipping.costCents === 0 ? "Free shipping" : "Shipping extra"}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
