import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Customer } from "@/models/Customer";
import { Order } from "@/models/Order";
import { formatMoneyPlain } from "@/lib/money";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  await connectDB();
  const customers = await Customer.find().sort({ totalSpentCents: -1, createdAt: -1 }).limit(200).lean();
  const orders = await Order.find({ customer: { $in: customers.map((c) => c._id) } })
    .sort({ createdAt: -1 })
    .select("customer orderNumber paymentStatus totalCents")
    .lean();
  const byCustomer = new Map<string, typeof orders>();
  for (const o of orders) {
    const k = String(o.customer);
    byCustomer.set(k, [...(byCustomer.get(k) ?? []), o]);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold">Customers</h1>
      <div className="space-y-3">
        {customers.map((c) => {
          const list = byCustomer.get(String(c._id)) ?? [];
          return (
            <details key={String(c._id)} className="card p-4">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span><b>{c.firstName} {c.lastName}</b> <span className="text-muted">· {c.email}</span></span>
                <span className="text-[13px]">{c.orderCount} paid orders · <b>{formatMoneyPlain(c.totalSpentCents)}</b> spent</span>
              </summary>
              <div className="mt-3 grid gap-4 border-t border-line pt-3 text-[13px] md:grid-cols-2">
                <div>
                  <p className="font-semibold">Contact</p>
                  <p>{c.email}</p><p>{c.phone}</p>
                  <p className="mt-2 font-semibold">Shipping</p>
                  <p>{c.shipping?.address}<br />{c.shipping?.state} {c.shipping?.zip}<br />{c.shipping?.country}</p>
                </div>
                <div>
                  <p className="font-semibold">Order history</p>
                  <ul className="space-y-1">
                    {list.map((o) => (
                      <li key={String(o._id)} className="flex items-center gap-2"><Link href={`/admin/orders/${o._id}`}>{o.orderNumber}</Link> <StatusBadge value={o.paymentStatus} /> {formatMoneyPlain(o.totalCents)}</li>
                    ))}
                    {list.length === 0 && <li className="text-muted">No orders.</li>}
                  </ul>
                </div>
              </div>
            </details>
          );
        })}
        {customers.length === 0 && <p className="text-muted">No customers yet.</p>}
      </div>
    </div>
  );
}
