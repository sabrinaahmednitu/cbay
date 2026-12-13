import { guardAdmin } from "@/lib/admin-guard";
import { orderUpdateSchema } from "@/lib/validation";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";

type Ctx = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[a-f\d]{24}$/i.test(id);

export async function GET(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const order = await Order.findById(id).lean();
  if (!order) return Response.json({ error: "Not found" }, { status: 404 });
  const payment = await Payment.findOne({ order: id }).lean();
  return Response.json({ order, payment });
}

// Admins can change fulfillment details only. Payment status is never editable here:
// it changes exclusively through verified Stripe webhooks and the refund route.
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = orderUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid update" }, { status: 400 });

  const current = await Order.findById(id).select("paymentStatus").lean();
  if (!current) return Response.json({ error: "Not found" }, { status: 404 });
  if (parsed.data.fulfillmentStatus && ["shipped", "delivered", "processing"].includes(parsed.data.fulfillmentStatus) && current.paymentStatus !== "paid") {
    return Response.json({ error: "Only paid orders can be processed or shipped." }, { status: 409 });
  }
  const order = await Order.findByIdAndUpdate(id, { $set: parsed.data }, { new: true }).lean();
  return Response.json({ order });
}
