"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";

type Card = {
  id: string; last4: string; label: string; initialCents: number; balanceCents: number; active: boolean; expiresAt: string | null;
  redemptions: { orderNumber: string; amountCents: number; status: string; createdAt: string }[];
};

const money = (c: number) => `$${(c / 100).toFixed(2)}`;

export function GiftCardManager({ cards }: { cards: Card[] }) {
  const router = useRouter();
  const [amount, setAmount] = useState("25");
  const [quantity, setQuantity] = useState("1");
  const [label, setLabel] = useState("");
  const [expires, setExpires] = useState("");
  const [created, setCreated] = useState<{ code: string; amountCents: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/giftcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, quantity, label: label || undefined, expiresAt: expires || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not create");
    setCreated(data.created);
    router.refresh();
  }

  async function patch(id: string, body: object) {
    await fetch(`/api/admin/giftcards/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="card grid items-end gap-3 p-5 sm:grid-cols-5">
        <label><span className="mb-1 block text-[13px] font-semibold">Balance (USD)</span><input className="field" type="number" min="1" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label><span className="mb-1 block text-[13px] font-semibold">How many</span><input className="field" type="number" min="1" max="50" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        <label><span className="mb-1 block text-[13px] font-semibold">Label (optional)</span><input className="field" value={label} onChange={(e) => setLabel(e.target.value)} /></label>
        <label><span className="mb-1 block text-[13px] font-semibold">Expires (optional)</span><input className="field" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} /></label>
        <button className="btn btn-primary" disabled={busy} type="submit">Create</button>
        {error && <p role="alert" className="text-danger sm:col-span-5">{error}</p>}
      </form>

      {created.length > 0 && (
        <div className="card border-amber bg-amber/10 p-5" role="status">
          <p className="font-bold">Copy these codes now. They are shown only once and cannot be recovered.</p>
          <ul className="mt-2 space-y-1 font-mono">
            {created.map((c) => (
              <li key={c.code} className="flex items-center gap-3">
                {c.code} <span className="text-muted">({money(c.amountCents)})</span>
                <button type="button" aria-label={`Copy ${c.code}`} onClick={() => navigator.clipboard.writeText(c.code)}><Copy size={14} /></button>
              </li>
            ))}
          </ul>
          <button className="btn btn-ghost btn-sm mt-3" onClick={() => setCreated([])}>I&apos;ve saved them</button>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[13px]">
          <thead className="text-muted"><tr><th className="p-3">Card</th><th>Initial</th><th>Remaining</th><th>Expires</th><th>Status</th><th>Redemptions</th><th /></tr></thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id} className="border-t border-line align-top">
                <td className="p-3 font-mono">…{c.last4}{c.label && <div className="font-sans text-[12px] text-muted">{c.label}</div>}</td>
                <td>{money(c.initialCents)}</td>
                <td className="font-bold">{money(c.balanceCents)}</td>
                <td>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : "Never"}</td>
                <td><span className={`badge ${c.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{c.active ? "active" : "inactive"}</span></td>
                <td>
                  {c.redemptions.length === 0 ? <span className="text-muted">None</span> : (
                    <ul className="space-y-0.5">{c.redemptions.map((r, i) => (<li key={i}>{r.orderNumber}: {money(r.amountCents)} <span className="text-muted">({r.status})</span></li>))}</ul>
                  )}
                </td>
                <td className="pr-3 text-right"><button className="btn btn-ghost btn-sm" onClick={() => patch(c.id, { active: !c.active })}>{c.active ? "Deactivate" : "Activate"}</button></td>
              </tr>
            ))}
            {cards.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted">No gift cards yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
