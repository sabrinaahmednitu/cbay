import { guardAdmin } from "@/lib/admin-guard";
import { Customer } from "@/models/Customer";
import { Order } from "@/models/Order";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim().slice(0, 80);
  const id = url.searchParams.get("id");

  if (id && /^[a-f\d]{24}$/i.test(id)) {
    const customer = await Customer.findById(id).lean();
    if (!customer) return Response.json({ error: "Not found" }, { status: 404 });
    const orders = await Order.find({ customer: id }).sort({ createdAt: -1 }).select("orderNumber totalCents giftCardCents paymentStatus fulfillmentStatus createdAt").lean();
    return Response.json({ customer, orders });
  }

  const filter = q
    ? { $or: [{ email: new RegExp(esc(q), "i") }, { firstName: new RegExp(esc(q), "i") }, { lastName: new RegExp(esc(q), "i") }] }
    : {};
  const customers = await Customer.find(filter).sort({ totalSpentCents: -1, createdAt: -1 }).limit(200).lean();
  return Response.json({ customers });
}
