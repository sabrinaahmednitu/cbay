import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order received" };

// This page only DISPLAYS the state. It never changes it: an order becomes "paid" solely
// through the verified Stripe webhook.
export default async function Success({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: number } = await searchParams;
  let status: string | null = null;
  if (number && /^CB-[A-Z0-9-]+$/.test(number)) {
    await connectDB();
    const o = await Order.findOne({ orderNumber: number }).select("paymentStatus").lean();
    status = o?.paymentStatus ?? null;
  }
  const paid = status === "paid";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-14 text-center">
        <CheckCircle2 size={56} className="mx-auto text-teal" aria-hidden="true" />
        <h1 className="mt-4 text-[26px] font-extrabold">{paid ? "Payment confirmed. Thank you!" : "Thanks, we're confirming your payment"}</h1>
        {number && <p className="mt-2 text-muted">Order <b className="text-ink">{number}</b></p>}
        <p className="mt-3">
          {paid
            ? "A confirmation email is on its way."
            : "Your bank is still confirming the payment. This usually takes a few seconds. Refresh this page, or check your email for the confirmation."}
        </p>
        <Link href="/" className="btn btn-primary mt-8">Continue shopping</Link>
      </main>
      <SiteFooter />
    </>
  );
}
