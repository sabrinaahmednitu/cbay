"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Gift, Lock, Loader2 } from "lucide-react";
import { shippingSchema, type ShippingInput } from "@/lib/validation";
import { formatMoney } from "@/lib/money";

type Props = {
  product: {
    id: string;
    title: string;
    image?: string;
    priceCents: number;
    shippingCents: number;
    currency: string;
    sellerName: string;
    deliveryBy: string;
  };
};

const COUNTRIES = ["United States", "Canada", "United Kingdom", "Australia", "Germany", "France", "Bangladesh", "India", "Singapore", "Japan"];

const FIELDS: { name: keyof ShippingInput; label: string; type?: string; autoComplete: string }[] = [
  { name: "firstName", label: "First Name", autoComplete: "given-name" },
  { name: "lastName", label: "Last Name", autoComplete: "family-name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { name: "country", label: "Country", autoComplete: "country-name" },
  { name: "state", label: "State", autoComplete: "address-level1" },
  { name: "address", label: "Address", autoComplete: "street-address" },
  { name: "zip", label: "ZIP Code", autoComplete: "postal-code" },
];

export function CheckoutForm({ product }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ShippingInput>({ resolver: zodResolver(shippingSchema), defaultValues: { country: "United States" } });

  const [giftCode, setGiftCode] = useState("");
  const [gift, setGift] = useState<{ code: string; last4: string; appliedCents: number } | null>(null);
  const [giftMsg, setGiftMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [giftBusy, setGiftBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const gross = product.priceCents + product.shippingCents;
  const applied = gift?.appliedCents ?? 0;
  const due = gross - applied;

  async function applyGift() {
    setGiftMsg(null);
    setGiftBusy(true);
    try {
      const res = await fetch("/api/giftcards/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: giftCode, productId: product.id, quantity: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGift(null);
        setGiftMsg({ ok: false, text: data.error ?? "Could not validate this gift card." });
      } else {
        setGift({ code: giftCode.trim().toUpperCase(), last4: data.last4, appliedCents: data.appliedCents });
        setGiftMsg({ ok: true, text: `Gift card ending ${data.last4} applied: -${formatMoney(data.appliedCents, product.currency)}` });
      }
    } catch {
      setGiftMsg({ ok: false, text: "Network error. Please try again." });
    } finally {
      setGiftBusy(false);
    }
  }

  async function onSubmit(values: ShippingInput) {
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: 1, shipping: values, giftCardCode: gift?.code }),
      });
      const data = await res.json();
      if (!res.ok) {
        const fields = data.fields as Record<string, string[] | undefined> | undefined;
        if (fields) {
          for (const [k, msgs] of Object.entries(fields)) {
            if (k === "giftCardCode") setGiftMsg({ ok: false, text: msgs?.[0] ?? "Invalid gift card" });
            else if (msgs?.[0]) setError(k as keyof ShippingInput, { message: msgs[0] });
          }
        }
        setFormError(data.error ?? "Something went wrong.");
        setSubmitting(false);
        return;
      }
      window.location.assign(data.url); // Stripe-hosted page (or the success page if a gift card covered everything)
    } catch {
      setFormError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        {/* Ship to */}
        <section aria-labelledby="ship">
          <h2 id="ship" className="mb-2 px-1 text-[18px] font-bold text-muted">Ship to</h2>
          <div className="card grid gap-x-5 gap-y-3 p-4 sm:grid-cols-2 sm:p-5">
            {FIELDS.map((f) => (
              <div key={f.name}>
                <label htmlFor={f.name} className="mb-1 block text-[13px] font-semibold">{f.label}:</label>
                {f.name === "country" ? (
                  <select id={f.name} className="field" autoComplete={f.autoComplete} aria-invalid={!!errors[f.name]} {...register(f.name)}>
                    {COUNTRIES.map((c) => (<option key={c}>{c}</option>))}
                  </select>
                ) : (
                  <input id={f.name} type={f.type ?? "text"} className="field" autoComplete={f.autoComplete} aria-invalid={!!errors[f.name]} aria-describedby={errors[f.name] ? `${f.name}-err` : undefined} {...register(f.name)} />
                )}
                {errors[f.name] && <p id={`${f.name}-err`} role="alert" className="mt-1 text-[12px] text-danger">{errors[f.name]?.message}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* Pay with */}
        <section aria-labelledby="pay">
          <h2 id="pay" className="mb-2 px-1 text-[18px] font-bold text-muted">Pay With</h2>
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-3 font-semibold text-muted"><Gift size={16} /> CBAY Gift Card</div>
            <div className="grid gap-5 p-5 md:grid-cols-[1fr_190px]">
              <div>
                <ul className="list-disc space-y-3 pl-5 text-[13px]">
                  <li>Have a CBAY Gift Card? Enter the code below to apply its balance to this order. Any remaining amount is paid securely by card through Stripe.</li>
                  <li>CBAY Gift Cards never expire unless stated on the card and have no fees. Only cards issued by CBAY can be used here.</li>
                </ul>
                <div className="mt-4 flex gap-2">
                  <label htmlFor="gift" className="sr-only">Gift card code</label>
                  <input id="gift" value={giftCode} onChange={(e) => setGiftCode(e.target.value)} placeholder="CBAY-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false} className="field font-mono uppercase" />
                  <button type="button" onClick={applyGift} disabled={giftBusy || giftCode.trim().length < 10} className="btn btn-ghost btn-sm shrink-0">
                    {giftBusy ? <Loader2 size={14} className="animate-spin" /> : "Apply"}
                  </button>
                </div>
                {giftMsg && <p role="status" className={`mt-2 text-[13px] ${giftMsg.ok ? "text-teal" : "text-danger"}`}>{giftMsg.text}</p>}
              </div>
              <div className="hidden items-center justify-center md:flex" aria-hidden="true">
                <div className="flex aspect-[1.6] w-full flex-col justify-between rounded-xl bg-gradient-to-br from-teal to-teal-dark p-3 text-white shadow">
                  <span className="text-[22px] font-extrabold leading-none">cbay</span>
                  <span className="text-[10px] font-bold tracking-[0.2em]">GIFT CARD</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Review */}
        <section aria-labelledby="review">
          <h2 id="review" className="mb-2 px-1 text-[18px] font-bold text-muted">Review item and shipping</h2>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span><span className="text-muted">Seller:</span> <b>{product.sellerName}</b></span>
              <a href="#" className="text-[13px]">Message to seller</a>
            </div>
            <div className="flex gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {product.image && <img src={product.image} alt="" className="h-[72px] w-24 shrink-0 rounded object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{product.title}</p>
                <p className="mt-3 text-[13px]">Qty: 1</p>
                <p className="mt-3 text-[13px]">Delivery</p>
                <p className="text-[13px] text-muted">By {product.deliveryBy}</p>
                <p className="text-[13px]">Standard Shipping - {product.shippingCents === 0 ? "Free" : formatMoney(product.shippingCents, product.currency)}</p>
              </div>
              <p className="shrink-0 text-[13px]">{formatMoney(product.priceCents, product.currency)}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Order summary */}
      <aside className="card p-4 lg:sticky lg:top-4" aria-label="Order summary">
        <dl className="space-y-2 text-[13px]">
          <div className="flex justify-between"><dt>Item (1)</dt><dd>{formatMoney(product.priceCents, product.currency)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{product.shippingCents === 0 ? "Free" : formatMoney(product.shippingCents, product.currency)}</dd></div>
          {gift && <div className="flex justify-between text-teal"><dt>Gift card (…{gift.last4})</dt><dd>-{formatMoney(applied, product.currency)}</dd></div>}
        </dl>
        <hr className="my-3 border-line" />
        <div className="flex items-baseline justify-between">
          <span className="text-[18px]">Order total</span>
          <span className="text-[20px] font-extrabold">{formatMoney(due, product.currency)}</span>
        </div>
        <button type="submit" disabled={submitting} className="btn btn-primary mt-4 w-full">
          {submitting ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : "Confirm Order"}
        </button>
        {formError && <p role="alert" className="mt-3 text-[13px] text-danger">{formError}</p>}
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><Lock size={12} /> {due === 0 ? "Fully covered by your gift card." : "You'll enter card details on Stripe's secure page."}</p>
      </aside>
    </form>
  );
}
