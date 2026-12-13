import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Eye, Flame, Heart } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductGallery } from "@/components/ProductGallery";
import { getProductBySlug } from "@/lib/products";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug).catch(() => null);
  return { title: p?.title ?? "Item not found" };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[84px_1fr] gap-3 py-1.5 sm:grid-cols-[110px_1fr]">
      <dt className="text-right text-muted">{label}:</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function ItemPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const mid = Math.ceil(p.specifics.length / 2);
  const left = p.specifics.slice(0, mid);
  const right = p.specifics.slice(mid);

  return (
    <>
      <SiteHeader breadcrumb={p.categoryPath} />
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)_280px]">
          {/* gallery */}
          <ProductGallery images={p.images} title={p.title} />

          {/* title + buy box */}
          <section className="min-w-0">
            <h1 className="text-[22px] font-extrabold leading-snug">{p.title}</h1>
            {p.subtitle && <p className="text-muted">{p.subtitle}</p>}
            {p.viewedPerHour > 0 && (
              <p className="mt-1 flex items-center gap-1 font-bold text-coral"><Flame size={16} /> {p.viewedPerHour} viewed per hour</p>
            )}
            <hr className="my-3 border-line" />

            <dl>
              <Row label="Condition">
                <b>{p.condition}</b>
                {p.conditionNote && <div className="text-[13px] italic text-muted">&ldquo;{p.conditionNote}&rdquo;</div>}
              </Row>
            </dl>

            <div className="card my-3 overflow-hidden bg-sand">
              <div className="grid grid-cols-[84px_1fr] items-start gap-3 p-4 sm:grid-cols-[110px_1fr]">
                <span className="pt-1 text-right text-muted">Price:</span>
                <div className="flex flex-col items-start gap-3">
                  <span className="text-[22px] font-extrabold leading-none">{formatMoney(p.priceCents, p.currency)}</span>
                  <div className="flex flex-col items-start gap-2">
                    {p.available && p.stock > 0 ? (
                      <Link href={`/checkout/${p.slug}`} className="btn btn-primary">Buy It Now</Link>
                    ) : (
                      <span className="badge bg-line text-muted">Currently unavailable</span>
                    )}
                    <span className="flex items-center justify-center gap-1 text-[12px] text-teal"><Eye size={14} /> Add to watch list</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 border-t border-line bg-white text-center">
                <div className="border-r border-line py-2"><div className="font-bold text-teal">{p.memberBadge || "Member"}</div><div className="text-[12px]">Member</div></div>
                <div className="py-2"><div className="font-bold text-teal">{p.watchers}</div><div className="text-[12px]">Watchers</div></div>
              </div>
            </div>

            <dl>
              <Row label="Shipping">
                <b>{p.shipping.costCents === 0 ? "FREE." : `${formatMoney(p.shipping.costCents, p.currency)}.`}</b> {p.shipping.estimate}
                <div className="text-[12px] text-muted">Item location: {p.shipping.location || "—"}</div>
                <div className="text-[12px] text-muted">Ships to: {p.shipping.shipsTo}</div>
              </Row>
              {p.paymentsInfo && <Row label="Payments">{p.paymentsInfo}</Row>}
              {p.returnsInfo && <Row label="Returns">{p.returnsInfo}</Row>}
              {p.coverageInfo && <Row label="Coverage">{p.coverageInfo}</Row>}
            </dl>
          </section>

          {/* seller info */}
          <aside className="space-y-4">
            <div className="card p-4">
              <h2 className="text-[16px] font-extrabold">Seller information</h2>
              <p className="mt-1">
                <b className="text-teal">{p.seller.name}</b> ({p.seller.feedbackCount})
              </p>
              <p className="text-[13px]">{p.seller.positivePercent}% Positive feedback</p>
              <hr className="my-3 border-dotted border-muted/50" />
              <ul className="space-y-1.5 text-[13px]">
                <li className="flex items-center gap-2 text-teal"><Heart size={15} /> Save this Seller</li>
                <li><Link href="/">Contact seller</Link></li>
                <li><Link href="/">See other items</Link></li>
              </ul>
            </div>
          </aside>
        </div>

        {/* description tab */}
        <div className="mt-10">
          <div className="inline-block rounded-t-md border border-b-0 border-line bg-white px-5 py-2.5 font-bold text-teal">Description</div>
          <div className="card rounded-tl-none p-5 sm:p-7">
            <p className="text-[13px] text-muted">Seller assumes all responsibility for this listing.</p>

            {p.specifics.length > 0 && (
              <section className="mt-4 rounded-md border border-line p-4 sm:p-5">
                <h2 className="mb-3 text-[16px] font-extrabold">Item specifics</h2>
                {p.sellerNotes && (
                  <div className="mb-3 rounded bg-amber/10 p-3 text-[13px]">
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span>Condition:</span><b>{p.condition}</b></div>
                    <div className="mt-1 grid grid-cols-[110px_1fr] gap-2"><span>Seller Notes:</span><span className="italic">&ldquo;{p.sellerNotes}&rdquo;</span></div>
                  </div>
                )}
                <div className="grid gap-x-10 sm:grid-cols-2">
                  <dl>{left.map((s) => (<div key={s.label} className="grid grid-cols-[130px_1fr] gap-2 py-1"><dt className="text-muted">{s.label}:</dt><dd>{s.value}</dd></div>))}</dl>
                  <dl>{right.map((s) => (<div key={s.label} className="grid grid-cols-[130px_1fr] gap-2 py-1"><dt className="text-muted">{s.label}:</dt><dd>{s.value}</dd></div>))}</dl>
                </div>
              </section>
            )}

            {/* plain text only: description is rendered as text, never as HTML */}
            <div className="mt-5 space-y-3 whitespace-pre-line text-[15px] leading-relaxed">{p.description}</div>
          </div>
        </div>

        <div className="mt-8 flex justify-between border-t border-line pt-3 text-[13px]">
          <Link href="/">Back to search results</Link>
          <a href="#top">Return to top</a>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
