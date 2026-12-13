import { Order } from "@/models/Order";
import { Customer } from "@/models/Customer";
import { Payment } from "@/models/Payment";

export async function getDashboardStats() {
  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);

  const [revenueAgg, totalOrders, totalCustomers, pending, paid, recent, daily] = await Promise.all([
    Payment.aggregate([
      { $match: { status: { $in: ["paid", "refunded"] } } },
      { $group: { _id: null, gross: { $sum: "$amountCents" }, refunded: { $sum: "$refundedCents" } } },
    ]),
    Order.countDocuments(),
    Customer.countDocuments(),
    Order.countDocuments({ paymentStatus: "pending" }),
    Order.countDocuments({ paymentStatus: "paid" }),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    Payment.aggregate([
      { $match: { status: { $in: ["paid", "refunded"] }, paidAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } }, cents: { $sum: { $subtract: ["$amountCents", "$refundedCents"] } } } },
    ]),
  ]);

  const gross = revenueAgg[0]?.gross ?? 0;
  const refunded = revenueAgg[0]?.refunded ?? 0;
  const map = new Map<string, number>(daily.map((d: { _id: string; cents: number }) => [d._id, d.cents]));
  const chart = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key.slice(5), revenue: (map.get(key) ?? 0) / 100 };
  });

  return {
    revenueCents: gross - refunded,
    totalOrders,
    totalCustomers,
    pending,
    paid,
    chart,
    recent: JSON.parse(JSON.stringify(recent)) as {
      _id: string; orderNumber: string; totalCents: number; giftCardCents: number; paymentStatus: string; fulfillmentStatus: string; createdAt: string;
      shippingAddress: { firstName: string; lastName: string; email: string };
    }[],
  };
}
