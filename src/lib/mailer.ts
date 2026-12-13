import nodemailer from "nodemailer";
import { escapeHtml, formatMoneyPlain } from "./money";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

async function send(to: string | undefined, subject: string, html: string) {
  if (!to) return;
  const t = getTransporter();
  if (!t) {
    console.warn(`[mail] SMTP not configured, skipped: "${subject}" -> ${to}`);
    return;
  }
  try {
    await t.sendMail({ from: process.env.EMAIL_FROM || "CBAY <no-reply@localhost>", to, subject, html });
  } catch (err) {
    // Email problems must never break payment processing.
    console.error("[mail] failed:", subject, err instanceof Error ? err.message : err);
  }
}

const admin = () => process.env.ADMIN_NOTIFY_EMAIL;

function layout(title: string, body: string) {
  return `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;color:#1d2433">
    <div style="font-size:26px;font-weight:800;letter-spacing:1px;color:#0d6e6e;padding:16px 0">CBAY</div>
    <h2 style="margin:0 0 12px;font-size:20px">${escapeHtml(title)}</h2>${body}
    <p style="color:#6b7280;font-size:12px;margin-top:28px">This message was sent by CBAY.</p></div>`;
}

type OrderMail = {
  orderNumber: string;
  email: string;
  name: string;
  items: { title: string; quantity: number; priceCents: number }[];
  totalCents: number;
  giftCardCents?: number;
  currency?: string;
  address?: string;
};

function orderTable(o: OrderMail) {
  const rows = o.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${escapeHtml(i.title)} × ${i.quantity}</td><td style="text-align:right">${formatMoneyPlain(i.priceCents * i.quantity, o.currency)}</td></tr>`,
    )
    .join("");
  const gc = o.giftCardCents ? `<tr><td>CBAY gift card</td><td style="text-align:right">-${formatMoneyPlain(o.giftCardCents, o.currency)}</td></tr>` : "";
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}${gc}
    <tr><td style="padding-top:10px;font-weight:700">Charged</td><td style="text-align:right;font-weight:700;padding-top:10px">${formatMoneyPlain(o.totalCents, o.currency)}</td></tr></table>`;
}

export const mail = {
  adminNewOrder: (o: OrderMail) =>
    send(admin(), `New order ${o.orderNumber}`, layout("New order placed", `<p>${escapeHtml(o.name)} (${escapeHtml(o.email)}) started order <b>${o.orderNumber}</b>. Awaiting payment confirmation.</p>${orderTable(o)}`)),
  adminPaymentSucceeded: (o: OrderMail, transactionId?: string) =>
    send(admin(), `Payment received for ${o.orderNumber}`, layout("Payment successful", `<p>Order <b>${o.orderNumber}</b> is paid.</p><p>Stripe transaction: ${escapeHtml(transactionId || "n/a")}</p>${orderTable(o)}`)),
  adminPaymentFailed: (o: OrderMail, reason?: string) =>
    send(admin(), `Payment failed for ${o.orderNumber}`, layout("Payment failed", `<p>Order <b>${o.orderNumber}</b> (${escapeHtml(o.email)}) payment did not go through.</p><p>Reason: ${escapeHtml(reason || "unknown")}</p>`)),
  adminRefund: (o: OrderMail, refundCents: number, refundId?: string) =>
    send(admin(), `Refund issued for ${o.orderNumber}`, layout("Refund processed", `<p>${formatMoneyPlain(refundCents, o.currency)} refunded on order <b>${o.orderNumber}</b>.</p><p>Stripe refund: ${escapeHtml(refundId || "n/a")}</p>`)),
  // Only the last 4 characters of a gift card are ever emailed, never the full code.
  adminGiftCardRedeemed: (info: { last4: string; amountCents: number; remainingCents: number; orderNumber: string }) =>
    send(admin(), `CBAY gift card redeemed (…${info.last4})`, layout("Gift card redeemed", `<p>Card ending <b>${escapeHtml(info.last4)}</b> was used on order <b>${info.orderNumber}</b>.</p><p>Applied: ${formatMoneyPlain(info.amountCents)} · Remaining balance: ${formatMoneyPlain(info.remainingCents)}</p>`)),
  customerOrderConfirmation: (o: OrderMail) =>
    send(o.email, `Your CBAY order ${o.orderNumber}`, layout("Thanks for your order", `<p>Hi ${escapeHtml(o.name)}, we received order <b>${o.orderNumber}</b>. We'll confirm as soon as your payment clears.</p>${orderTable(o)}${o.address ? `<p style="font-size:13px;color:#6b7280">Shipping to: ${escapeHtml(o.address)}</p>` : ""}`)),
  customerPaymentConfirmation: (o: OrderMail) =>
    send(o.email, `Payment confirmed for ${o.orderNumber}`, layout("Payment confirmed", `<p>Hi ${escapeHtml(o.name)}, your payment for order <b>${o.orderNumber}</b> was successful. The seller will prepare your item for shipping.</p>${orderTable(o)}`)),
  customerRefund: (o: OrderMail, refundCents: number) =>
    send(o.email, `Refund for order ${o.orderNumber}`, layout("Your refund is on the way", `<p>Hi ${escapeHtml(o.name)}, we refunded ${formatMoneyPlain(refundCents, o.currency)} for order <b>${o.orderNumber}</b>. It can take 5–10 business days to appear on your statement.</p>`)),
};
