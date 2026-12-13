import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { Logo } from "@/components/Logo";
import { getProductBySlug } from "@/lib/products";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const by = new Date();
  by.setDate(by.getDate() + p.shipping.deliveryDays);
  const deliveryBy = by.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="min-h-screen bg-sand">
      <div className="mx-auto max-w-[1000px] px-4 py-5">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <span className="text-[26px] font-bold text-ink">Checkout</span>
          </div>
          <p className="text-right text-[12px]">
            How do you like our checkout?<br /><Link href="/">Tell us what you think</Link>
          </p>
        </header>

        {p.available && p.stock > 0 ? (
          <CheckoutForm
            product={{
              id: p.id,
              title: p.title,
              image: p.images[0],
              priceCents: p.priceCents,
              shippingCents: p.shipping.costCents,
              currency: p.currency,
              sellerName: p.seller.name,
              deliveryBy,
            }}
          />
        ) : (
          <div className="card p-8 text-center">
            <p className="font-bold">Sorry, this item is no longer available.</p>
            <Link href="/" className="btn btn-primary mt-4">Keep shopping</Link>
          </div>
        )}

        <footer className="mt-10 text-[12px] text-muted">
          Copyright &copy; {new Date().getFullYear()} CBAY. All Rights Reserved. User Agreement, Privacy, Cookies and Ad Choice.
        </footer>
      </div>
    </div>
  );
}
