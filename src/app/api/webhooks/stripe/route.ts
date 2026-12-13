import type Stripe from "stripe";
import { connectDB } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { Payment } from "@/models/Payment";
import { Order } from "@/models/Order";
import { markOrderFailedOrCancelled, markOrderPaid, orderMail } from "@/lib/orders";
import { mail } from "@/lib/mailer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  // The signature is computed over the RAW body, so read it as text, not JSON.
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(raw, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  await connectDB();

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        // "completed" can fire for delayed methods before money arrives, so require "paid".
        if (s.payment_status !== "paid") break;
        const orderId = s.metadata?.orderId;
        if (!orderId || !(await claimEvent(orderId, event.id))) break;
        const piId = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
        let chargeId: string | undefined;
        if (piId) {
          const pi = await getStripe().paymentIntents.retrieve(piId);
          chargeId = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id;
        }
        await markOrderPaid(orderId, { paymentIntentId: piId, chargeId });
        break;
      }

      case "checkout.session.async_payment_failed":
      case "payment_intent.payment_failed": {
        const obj = event.data.object as Stripe.Checkout.Session | Stripe.PaymentIntent;
        const orderId = obj.metadata?.orderId;
        if (!orderId || !(await claimEvent(orderId, event.id))) break;
        const reason =
          "last_payment_error" in obj ? obj.last_payment_error?.message ?? "Card was declined" : "Asynchronous payment failed";
        await markOrderFailedOrCancelled(orderId, "failed", reason);
        break;
      }

      case "checkout.session.expired": {
        const s = event.data.object as Stripe.Checkout.Session;
        const orderId = s.metadata?.orderId;
        if (!orderId || !(await claimEvent(orderId, event.id))) break;
        await markOrderFailedOrCancelled(orderId, "cancelled", "Checkout session expired");
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (!piId) break;
        const payment = await Payment.findOne({ stripePaymentIntentId: piId }).select("+processedEvents");
        if (!payment || payment.processedEvents.includes(event.id)) break;
        await syncRefundState(payment._id, charge.amount_refunded, event.id);
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error("[stripe webhook] handler error", event.type, err);
    // 500 makes Stripe retry later; our handlers are idempotent.
    return new Response("Handler error", { status: 500 });
  }

  return Response.json({ received: true });
}

/** Records an event id on the payment; returns false when it was already processed. */
async function claimEvent(orderId: string, eventId: string) {
  const res = await Payment.updateOne({ order: orderId, processedEvents: { $ne: eventId } }, { $push: { processedEvents: eventId } });
  return res.modifiedCount > 0;
}

/** Brings our records in line with Stripe's refunded total (used for refunds made in the Stripe dashboard too). */
async function syncRefundState(paymentId: unknown, totalRefundedCents: number, eventId: string) {
  const payment = await Payment.findById(paymentId);
  if (!payment) return;
  const previous = payment.refundedCents;
  payment.refundedCents = totalRefundedCents;
  payment.processedEvents.push(eventId);
  const full = totalRefundedCents >= payment.amountCents;
  if (full) payment.status = "refunded";
  await payment.save();

  const order = await Order.findById(payment.order);
  if (!order) return;
  if (full && order.paymentStatus !== "refunded") {
    order.paymentStatus = "refunded";
    await order.save();
  }
  const delta = totalRefundedCents - previous;
  if (delta > 0) {
    const m = orderMail(order.toObject());
    await Promise.all([mail.adminRefund(m, delta), mail.customerRefund(m, delta)]);
  }
}
