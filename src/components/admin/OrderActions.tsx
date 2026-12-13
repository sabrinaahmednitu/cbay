"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  id: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  trackingNumber: string;
  notes: string;
  refundableCents: number;
  canRefund: boolean;
};

export function OrderActions({ id, paymentStatus, fulfillmentStatus, trackingNumber, notes, refundableCents, canRefund }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(fulfillmentStatus);
  const [tracking, setTracking] = useState(trackingNumber);
  const [note, setNote] = useState(notes);
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveFulfillment() {
    setBusy(true);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fulfillmentStatus: status, trackingNumber: tracking, notes: note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: data.error ?? "Could not save" });
    if (res.ok) router.refresh();
  }

  async function refund() {
    const label = amount ? `$${Number(amount).toFixed(2)}` : `the full remaining $${(refundableCents / 100).toFixed(2)}`;
    if (!confirm(`Refund ${label} through Stripe? This cannot be undone.`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/orders/${id}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(amount ? { amount: Number(amount) } : {}),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Refund sent to Stripe." } : { ok: false, text: data.error ?? "Refund failed" });
    if (res.ok) { setAmount(""); router.refresh(); }
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-3 p-5">
        <h2 className="font-bold">Fulfillment</h2>
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Status</span>
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["unfulfilled", "processing", "shipped", "delivered", "cancelled"].map((s) => (<option key={s}>{s}</option>))}
          </select>
        </label>
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Tracking number</span>
          <input className="field" value={tracking} onChange={(e) => setTracking(e.target.value)} />
        </label>
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Internal notes</span>
          <textarea className="field h-auto py-2" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={saveFulfillment}>Save fulfillment</button>
        {paymentStatus !== "paid" && <p className="text-[12px] text-muted">Orders can only be processed or shipped once payment is confirmed by Stripe.</p>}
      </section>

      {canRefund && (
        <section className="card space-y-3 p-5">
          <h2 className="font-bold">Refund</h2>
          <p className="text-[13px] text-muted">Refundable: ${(refundableCents / 100).toFixed(2)}. Leave the amount empty for a full refund.</p>
          <input className="field" type="number" min="0.01" step="0.01" placeholder="Amount (USD)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button className="btn btn-danger btn-sm" disabled={busy || refundableCents <= 0} onClick={refund}>Refund via Stripe</button>
        </section>
      )}
      {msg && <p role="status" className={msg.ok ? "text-teal" : "text-danger"}>{msg.text}</p>}
    </div>
  );
}
