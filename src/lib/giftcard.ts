import crypto from "node:crypto";
import type { Types } from "mongoose";
import { GiftCard } from "@/models/GiftCard";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function hashCode(code: string) {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

function chunk(n: number) {
  let out = "";
  for (let i = 0; i < n; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

export function generateCode() {
  return `CBAY-${chunk(4)}-${chunk(4)}-${chunk(4)}`;
}

export type GiftCardCheck =
  | { ok: true; id: Types.ObjectId; last4: string; balanceCents: number }
  | { ok: false; error: string };

// Same generic message for unknown / inactive / expired so codes cannot be probed.
const INVALID = "This gift card is not valid or has no balance.";

export async function checkGiftCard(code: string): Promise<GiftCardCheck> {
  const card = await GiftCard.findOne({ codeHash: hashCode(code) }).select("+codeHash").lean();
  if (!card || !card.active) return { ok: false, error: INVALID };
  if (card.expiresAt && card.expiresAt.getTime() <= Date.now()) return { ok: false, error: INVALID };
  if (card.balanceCents <= 0) return { ok: false, error: INVALID };
  return { ok: true, id: card._id, last4: card.last4, balanceCents: card.balanceCents };
}

/**
 * Atomically reserve up to `maxCents` of a card's balance for an order.
 * The conditional update guarantees two concurrent checkouts can never spend the same money.
 */
export async function reserveGiftCard(code: string, maxCents: number, order: { id: Types.ObjectId; number: string }) {
  if (maxCents <= 0) return null;
  const check = await checkGiftCard(code);
  if (!check.ok) return null;
  const amount = Math.min(check.balanceCents, maxCents);
  const now = new Date();
  const updated = await GiftCard.findOneAndUpdate(
    {
      _id: check.id,
      active: true,
      balanceCents: { $gte: amount },
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: now } }],
    },
    {
      $inc: { balanceCents: -amount },
      $push: { redemptions: { order: order.id, orderNumber: order.number, amountCents: amount, status: "reserved" } },
    },
    { new: true },
  ).lean();
  if (!updated) return null;
  return { cardId: updated._id, amountCents: amount, last4: updated.last4 };
}

/** Payment confirmed: mark the reservation as redeemed. Returns details once (idempotent). */
export async function settleGiftCard(cardId: Types.ObjectId | string, orderId: Types.ObjectId | string) {
  const card = await GiftCard.findOneAndUpdate(
    { _id: cardId, redemptions: { $elemMatch: { order: orderId, status: "reserved" } } },
    { $set: { "redemptions.$.status": "redeemed", "redemptions.$.settledAt": new Date() } },
    { new: true },
  ).lean();
  if (!card) return null;
  const r = card.redemptions.find((x) => String(x.order) === String(orderId));
  return { last4: card.last4, amountCents: r?.amountCents ?? 0, remainingCents: card.balanceCents, orderNumber: r?.orderNumber ?? "" };
}

/** Payment failed / expired / cancelled: give the reserved balance back (idempotent). */
export async function releaseGiftCard(cardId: Types.ObjectId | string, orderId: Types.ObjectId | string) {
  const card = await GiftCard.findOne({ _id: cardId, redemptions: { $elemMatch: { order: orderId, status: "reserved" } } }).lean();
  if (!card) return false;
  const r = card.redemptions.find((x) => String(x.order) === String(orderId) && x.status === "reserved");
  if (!r) return false;
  const res = await GiftCard.updateOne(
    { _id: cardId, redemptions: { $elemMatch: { order: orderId, status: "reserved" } } },
    {
      $inc: { balanceCents: r.amountCents },
      $set: { "redemptions.$.status": "released", "redemptions.$.settledAt": new Date() },
    },
  );
  return res.modifiedCount > 0;
}
