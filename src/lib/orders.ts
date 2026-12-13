import crypto from "node:crypto";
import type { Types } from "mongoose";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";
import { Customer } from "@/models/Customer";
import { Product } from "@/models/Product";
import { mail } from "./mailer";
import { releaseGiftCard, settleGiftCard } from "./giftcard";

export function newOrderNumber() {
  return `CB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

type PopulatedOrder = Awaited<ReturnType<typeof loadOrder>>;

export async function loadOrder(id: Types.ObjectId | string) {
  return Order.findById(id).lean();
}

function toMail(o: NonNullable<PopulatedOrder>) {
  const a = o.shippingAddress!;
  return {
    orderNumber: o.orderNumber,
    email: a.email,
    name: `${a.firstName} ${a.lastName}`,
    items: o.items.map((i) => ({ title: i.title, quantity: i.quantity, priceCents: i.priceCents })),
    totalCents: o.totalCents,
    giftCardCents: o.giftCardCents,
    currency: o.currency,
    address: `${a.address}, ${a.state} ${a.zip}, ${a.country}`,
  };
}

export const orderMail = toMail;

/**
 * Called ONLY from the verified Stripe webhook (or for a gift-card-covered order after
 * server-side validation). Idempotent: running it twice never double-counts.
 */
export async function markOrderPaid(orderId: Types.ObjectId | string, stripe?: { paymentIntentId?: string; chargeId?: string }) {
  const claimed = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $in: ["pending", "failed"] } },
    { $set: { paymentStatus: "paid" } },
    { new: true },
  ).lean();
  if (!claimed) return null; // already paid / refunded / cancelled

  await Payment.updateOne(
    { order: orderId },
    {
      $set: {
        status: "paid",
        paidAt: new Date(),
        ...(stripe?.paymentIntentId ? { stripePaymentIntentId: stripe.paymentIntentId } : {}),
        ...(stripe?.chargeId ? { stripeChargeId: stripe.chargeId } : {}),
      },
    },
  );

  // Stock, customer totals
  for (const item of claimed.items) {
    await Product.updateOne({ _id: item.product, stock: { $gt: 0 } }, { $inc: { stock: -item.quantity } });
  }
  await Product.updateMany({ _id: { $in: claimed.items.map((i) => i.product) }, stock: { $lte: 0 } }, { $set: { stock: 0, available: false } });
  await Customer.updateOne({ _id: claimed.customer }, { $inc: { totalSpentCents: claimed.totalCents + claimed.giftCardCents, orderCount: 1 } });

  if (claimed.giftCard) {
    const settled = await settleGiftCard(claimed.giftCard, claimed._id);
    if (settled) await mail.adminGiftCardRedeemed(settled);
  }

  const m = toMail(claimed);
  await Promise.all([
    mail.adminPaymentSucceeded(m, stripe?.paymentIntentId),
    mail.customerPaymentConfirmation(m),
  ]);
  return claimed;
}

export async function markOrderFailedOrCancelled(
  orderId: Types.ObjectId | string,
  status: "failed" | "cancelled",
  reason?: string,
) {
  const order = await Order.findOneAndUpdate(
    // A failed order can still be cancelled when its Checkout Session expires; a paid one never is.
    { _id: orderId, paymentStatus: status === "cancelled" ? { $in: ["pending", "failed"] } : "pending" },
    { $set: { paymentStatus: status, ...(status === "cancelled" ? { fulfillmentStatus: "cancelled" } : {}) } },
    { new: true },
  ).lean();
  if (!order) return null;
  await Payment.updateOne({ order: orderId }, { $set: { status, failureReason: reason } });
  // A failed attempt may be retried on the same Checkout Session, but gift card money is only
  // held while the order is open; cancelled orders always release it.
  if (order.giftCard && status === "cancelled") await releaseGiftCard(order.giftCard, order._id);
  if (status === "failed") await mail.adminPaymentFailed(toMail(order), reason);
  return order;
}
