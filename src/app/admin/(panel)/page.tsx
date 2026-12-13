import Link from "next/link";
import { connectDB } from "@/lib/db";
import { getDashboardStats } from "@/lib/stats";
import { formatMoneyPlain } from "@/lib/money";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  await connectDB();
  const s = await getDashboardStats();
  const cards = [
    { label: "Total revenue", value: formatMoneyPlain(s.revenueCents), note: "net of refunds" },
    { label: "Total orders", value: String(s.totalOrders) },
    { label: "Total customers", value: String(s.totalCustomers) },
    { label: "Pending payments", value: String(s.pending) },
    { label: "Successful payments", value: String(s.paid) },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-[22px] font-extrabold">Dashboard</h1>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Key figures">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">{c.label}</p>
            <p className="mt-1 text-[24px] font-extrabold">{c.value}</p>
            {c.note && <p className="text-[12px] text-muted">{c.note}</p>}
          </div>
        ))}
      </section>

      <section className="card p-4">
        <h2 className="mb-2 font-bold">Revenue, last 30 days</h2>
        <RevenueChart data={s.chart} />
      </section>

      <section className="card overflow-x-auto p-4">
        <h2 className="mb-2 font-bold">Recent orders</h2>
        {s.recent.length === 0 ? (
          <p className="text-muted">No orders yet.</p>
        ) : (
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="text-muted"><tr><th className="py-1.5">Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Fulfillment</th><th>Date</th></tr></thead>
            <tbody>
              {s.recent.map((o) => (
                <tr key={o._id} className="border-t border-line">
                  <td className="py-2"><Link href={`/admin/orders/${o._id}`}>{o.orderNumber}</Link></td>
                  <td>{o.shippingAddress.firstName} {o.shippingAddress.lastName}</td>
                  <td>{formatMoneyPlain(o.totalCents + o.giftCardCents)}</td>
                  <td><StatusBadge value={o.paymentStatus} /></td>
                  <td><StatusBadge value={o.fulfillmentStatus} /></td>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
