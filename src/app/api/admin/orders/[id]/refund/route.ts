import { guardAdmin } from "@/lib/admin-guard";
import { refundSchema } from "@/lib/validation";
import { getStripe } from "@/lib/stripe";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";
import { orderMail } from "@/lib/orders";
import { mail } from "@/lib/mailer";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return Response.json({ error: "Not found" }, { status: 404 });

  const parsed = refundSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid refund request" }, { status: 400 });

  const order = await Order.findById(id);
  const payment = await Payment.findOne({ order: id });
  if (!order || !payment) return Response.json({ error: "Not found" }, { status: 404 });
  if (!payment.stripePaymentIntentId || !["paid"].includes(order.paymentStatus)) {
    return Response.json({ error: "Only paid Stripe orders can be refunded." }, { status: 409 });
  }

  const refundable = payment.amountCents - payment.refundedCents;
  const requested = parsed.data.amount ? Math.round(parsed.data.amount * 100) : refundable;
  if (requested <= 0 || requested > refundable) {
    return Response.json({ error: `Refund must be between $0.01 and $${(refundable / 100).toFixed(2)}.` }, { status: 400 });
  }

  try {
    const refund = await getStripe().refunds.create(
      { payment_intent: payment.stripePaymentIntentId, amount: requested, reason: parsed.data.reason, metadata: { orderId: String(order._id) } },
      { idempotencyKey: `refund-${order._id}-${payment.refundedCents}-${requested}` },
    );

    payment.refundedCents += requested;
    payment.refunds.push({ stripeRefundId: refund.id, amountCents: requested, reason: parsed.data.reason, createdAt: new Date() });
    const full = payment.refundedCents >= payment.amountCents;
    if (full) payment.status = "refunded";
    await payment.save();
    if (full) {
      order.paymentStatus = "refunded";
      order.fulfillmentStatus = "cancelled";
      await order.save();
    }

    const m = orderMail(order.toObject());
    await Promise.all([mail.adminRefund(m, requested, refund.id), mail.customerRefund(m, requested)]);
    return Response.json({ ok: true, refundId: refund.id, refundedCents: payment.refundedCents, fullyRefunded: full });
  } catch (err) {
    console.error("[refund] stripe error", err);
    return Response.json({ error: "Stripe could not process this refund." }, { status: 502 });
  }
}
