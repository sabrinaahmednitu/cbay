"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

type Row = {
  _id: string; orderNumber: string; totalCents: number; giftCardCents: number; paymentStatus: string; fulfillmentStatus: string; createdAt: string;
  shippingAddress: { firstName: string; lastName: string; email: string };
};

const money = (c: number) => `$${(c / 100).toFixed(2)}`;

export function OrdersTable() {
  const [q, setQ] = useState("");
  const [payment, setPayment] = useState("");
  const [fulfillment, setFulfillment] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ orders: Row[]; pages: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ page: String(page) });
    if (q) p.set("q", q);
    if (payment) p.set("payment", payment);
    if (fulfillment) p.set("fulfillment", fulfillment);
    const res = await fetch(`/api/admin/orders?${p}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [q, payment, fulfillment, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-muted" />
          <input aria-label="Search orders" className="field pl-9" placeholder="Search order #, name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select aria-label="Payment status" className="field w-auto" value={payment} onChange={(e) => { setPayment(e.target.value); setPage(1); }}>
          <option value="">All payments</option>
          {["pending", "paid", "failed", "refunded", "cancelled"].map((s) => (<option key={s}>{s}</option>))}
        </select>
        <select aria-label="Fulfillment status" className="field w-auto" value={fulfillment} onChange={(e) => { setFulfillment(e.target.value); setPage(1); }}>
          <option value="">All fulfillment</option>
          {["unfulfilled", "processing", "shipped", "delivered", "cancelled"].map((s) => (<option key={s}>{s}</option>))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-[13px]">
          <thead className="text-muted"><tr><th className="p-3">Order</th><th>Customer</th><th>Charged</th><th>Payment</th><th>Fulfillment</th><th>Date</th></tr></thead>
          <tbody className={loading ? "opacity-50" : ""}>
            {data?.orders.map((o) => (
              <tr key={o._id} className="border-t border-line">
                <td className="p-3"><Link href={`/admin/orders/${o._id}`}>{o.orderNumber}</Link></td>
                <td>{o.shippingAddress.firstName} {o.shippingAddress.lastName}<div className="text-[12px] text-muted">{o.shippingAddress.email}</div></td>
                <td>{money(o.totalCents)}{o.giftCardCents > 0 && <div className="text-[12px] text-muted">+{money(o.giftCardCents)} gift card</div>}</td>
                <td><StatusBadge value={o.paymentStatus} /></td>
                <td><StatusBadge value={o.fulfillmentStatus} /></td>
                <td>{new Date(o.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {data && data.orders.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">No orders match.</td></tr>}
          </tbody>
        </table>
      </div>

      {data && data.pages > 1 && (
        <div className="flex items-center gap-3 text-[13px]">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
