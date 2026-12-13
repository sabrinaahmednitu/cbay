import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { OrderActions } from "@/components/admin/OrderActions";
import { formatMoneyPlain } from "@/lib/money";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  await connectDB();
  const order = await Order.findById(id).lean();
  if (!order) notFound();
  const payment = await Payment.findOne({ order: id }).lean();
  const a = order.shippingAddress!;
  const refundable = payment ? payment.amountCents - payment.refundedCents : 0;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/orders" className="text-[13px]">&larr; All orders</Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-[22px] font-extrabold">
          {order.orderNumber} <StatusBadge value={order.paymentStatus} /> <StatusBadge value={order.fulfillmentStatus} />
        </h1>
        <p className="text-[13px] text-muted">Placed {new Date(order.createdAt).toLocaleString()}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-2 font-bold">Items</h2>
            {order.items.map((i, n) => (
              <div key={n} className="flex items-center gap-3 border-t border-line py-2 first:border-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image && <img src={i.image} alt="" className="h-12 w-16 rounded object-cover" />}
                <span className="flex-1">{i.title} × {i.quantity}</span>
                <span>{formatMoneyPlain(i.priceCents * i.quantity)}</span>
              </div>
            ))}
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[13px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoneyPlain(order.subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{formatMoneyPlain(order.shippingCents)}</dd></div>
              {order.giftCardCents > 0 && <div className="flex justify-between"><dt>CBAY gift card</dt><dd>-{formatMoneyPlain(order.giftCardCents)}</dd></div>}
              <div className="flex justify-between text-[15px] font-extrabold"><dt>Charged via Stripe</dt><dd>{formatMoneyPlain(order.totalCents)}</dd></div>
            </dl>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-2 font-bold">Customer</h2>
              <p>{a.firstName} {a.lastName}</p>
              <p className="text-[13px]">{a.email}</p>
              <p className="text-[13px]">{a.phone}</p>
            </section>
            <section className="card p-5">
              <h2 className="mb-2 font-bold">Shipping address</h2>
              <p className="text-[13px]">{a.address}<br />{a.state} {a.zip}<br />{a.country}</p>
            </section>
          </div>

          <section className="card p-5">
            <h2 className="mb-2 font-bold">Payment</h2>
            <dl className="grid gap-x-4 gap-y-1 text-[13px] sm:grid-cols-[170px_1fr]">
              <dt className="text-muted">Status</dt><dd><StatusBadge value={payment?.status ?? order.paymentStatus} /></dd>
              <dt className="text-muted">Stripe payment intent</dt><dd className="break-all font-mono">{payment?.stripePaymentIntentId ?? "—"}</dd>
              <dt className="text-muted">Stripe charge</dt><dd className="break-all font-mono">{payment?.stripeChargeId ?? "—"}</dd>
              <dt className="text-muted">Checkout session</dt><dd className="break-all font-mono">{payment?.stripeSessionId ?? "—"}</dd>
              <dt className="text-muted">Paid at</dt><dd>{payment?.paidAt ? new Date(payment.paidAt).toLocaleString() : "—"}</dd>
              <dt className="text-muted">Refunded</dt><dd>{formatMoneyPlain(payment?.refundedCents ?? 0)}</dd>
              {payment?.failureReason && (<><dt className="text-muted">Failure</dt><dd>{payment.failureReason}</dd></>)}
            </dl>
            {payment && payment.refunds.length > 0 && (
              <ul className="mt-3 border-t border-line pt-2 text-[13px]">
                {payment.refunds.map((r) => (
                  <li key={r.stripeRefundId}>{formatMoneyPlain(r.amountCents ?? 0)} · <span className="font-mono">{r.stripeRefundId}</span> · {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <OrderActions
          id={String(order._id)}
          paymentStatus={order.paymentStatus}
          fulfillmentStatus={order.fulfillmentStatus}
          trackingNumber={order.trackingNumber ?? ""}
          notes={order.notes ?? ""}
          refundableCents={refundable}
          canRefund={order.paymentStatus === "paid" && !!payment?.stripePaymentIntentId}
        />
      </div>
    </div>
  );
}
