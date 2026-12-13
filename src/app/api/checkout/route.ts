import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { clientIp, limitedResponse, rateLimit } from "@/lib/rate-limit";
import { checkoutRequestSchema } from "@/lib/validation";
import { appUrl, getStripe } from "@/lib/stripe";
import { newOrderNumber, markOrderPaid, orderMail } from "@/lib/orders";
import { releaseGiftCard, reserveGiftCard } from "@/lib/giftcard";
import { mail } from "@/lib/mailer";
import { Product } from "@/models/Product";
import { Customer } from "@/models/Customer";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";

export async function POST(req: Request) {
  const rl = rateLimit(`checkout:${clientIp(req)}`, 12, 10 * 60_000);
  if (!rl.ok) return limitedResponse(rl.retryAfter);

  const body = await req.json().catch(() => null);
  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Please correct the highlighted fields.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  const { productId, quantity, shipping, giftCardCode } = parsed.data;

  await connectDB();

  // Prices ALWAYS come from the database, never from the browser.
  const product = await Product.findById(productId).lean();
  if (!product || !product.available || product.stock < quantity) {
    return Response.json({ error: "Sorry, this item is no longer available." }, { status: 409 });
  }

  const subtotalCents = product.priceCents * quantity;
  const shippingCents = product.shipping?.costCents ?? 0;
  const grossCents = subtotalCents + shippingCents;

  const customer = await Customer.findOneAndUpdate(
    { email: shipping.email },
    {
      $set: {
        firstName: shipping.firstName,
        lastName: shipping.lastName,
        phone: shipping.phone,
        shipping: { country: shipping.country, state: shipping.state, address: shipping.address, zip: shipping.zip },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const orderId = new Types.ObjectId();
  const orderNumber = newOrderNumber();

  // Reserve gift card balance atomically BEFORE creating the Stripe session.
  let gift: { cardId: Types.ObjectId; amountCents: number; last4: string } | null = null;
  if (giftCardCode) {
    gift = await reserveGiftCard(giftCardCode, grossCents, { id: orderId, number: orderNumber });
    if (!gift) {
      return Response.json({ error: "This gift card is not valid or has no balance.", fields: { giftCardCode: ["Invalid gift card"] } }, { status: 400 });
    }
  }
  const giftCardCents = gift?.amountCents ?? 0;
  const totalCents = grossCents - giftCardCents; // amount that Stripe will charge

  const order = await Order.create({
    _id: orderId,
    orderNumber,
    customer: customer._id,
    items: [{ product: product._id, title: product.title, image: product.images[0], priceCents: product.priceCents, quantity }],
    shippingAddress: shipping,
    subtotalCents,
    shippingCents,
    giftCardCents,
    giftCard: gift?.cardId,
    totalCents,
    currency: product.currency,
    paymentStatus: "pending",
  });
  await Customer.updateOne({ _id: customer._id }, { $addToSet: { orders: order._id } });

  const payment = await Payment.create({ order: order._id, amountCents: totalCents, currency: product.currency, status: "pending" });
  await Order.updateOne({ _id: order._id }, { $set: { payment: payment._id } });

  const mailData = orderMail(order.toObject());
  void mail.adminNewOrder(mailData);
  void mail.customerOrderConfirmation(mailData);

  // Gift card covers everything: no card payment needed. This is a server-side decision
  // made after the atomic reservation above, not a frontend redirect.
  if (totalCents === 0) {
    await markOrderPaid(order._id);
    return Response.json({ url: `${appUrl()}/checkout/success?order=${orderNumber}` });
  }

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: shipping.email,
      client_reference_id: String(order._id),
      metadata: { orderId: String(order._id), orderNumber },
      payment_intent_data: { metadata: { orderId: String(order._id), orderNumber } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: product.currency,
            unit_amount: totalCents,
            product_data: {
              name: `Order ${orderNumber}`,
              description:
                giftCardCents > 0
                  ? `${product.title} (after ${(giftCardCents / 100).toFixed(2)} CBAY gift card credit)`
                  : product.title,
            },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1h; webhook releases gift card on expiry
      success_url: `${appUrl()}/checkout/success?order=${orderNumber}`,
      cancel_url: `${appUrl()}/checkout/cancelled?order=${orderNumber}&product=${product.slug}`,
    });

    await Payment.updateOne({ _id: payment._id }, { $set: { stripeSessionId: session.id } });
    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[checkout] stripe error", err);
    // Roll back so nothing is left half-reserved.
    await Order.updateOne({ _id: order._id }, { $set: { paymentStatus: "cancelled", fulfillmentStatus: "cancelled" } });
    await Payment.updateOne({ _id: payment._id }, { $set: { status: "cancelled", failureReason: "Could not create Stripe session" } });
    if (gift) await releaseGiftCard(gift.cardId, order._id);
    return Response.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 });
  }
}
