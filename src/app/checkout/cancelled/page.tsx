import Link from "next/link";
import { XCircle } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = { title: "Payment cancelled" };

export default async function Cancelled({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams;
  const back = product && /^[a-z0-9-]+$/.test(product) ? `/item/${product}` : "/";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-14 text-center">
        <XCircle size={56} className="mx-auto text-coral" aria-hidden="true" />
        <h1 className="mt-4 text-[26px] font-extrabold">Payment cancelled</h1>
        <p className="mt-3">No money was taken. Any gift card balance you applied is returned automatically when the checkout session expires.</p>
        <Link href={back} className="btn btn-primary mt-8">Back to the item</Link>
      </main>
      <SiteFooter />
    </>
  );
}
