import { guardAdmin } from "@/lib/admin-guard";
import { Order } from "@/models/Order";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim().slice(0, 80);
  const payment = url.searchParams.get("payment");
  const fulfillment = url.searchParams.get("fulfillment");
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = 25;

  const filter: Record<string, unknown> = {};
  if (payment && ["pending", "paid", "failed", "refunded", "cancelled"].includes(payment)) filter.paymentStatus = payment;
  if (fulfillment && ["unfulfilled", "processing", "shipped", "delivered", "cancelled"].includes(fulfillment)) filter.fulfillmentStatus = fulfillment;
  if (q) {
    const rx = new RegExp(esc(q), "i");
    filter.$or = [{ orderNumber: rx }, { "shippingAddress.email": rx }, { "shippingAddress.lastName": rx }, { "shippingAddress.firstName": rx }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return Response.json({ orders, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
