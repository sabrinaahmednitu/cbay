import { guardAdmin } from "@/lib/admin-guard";
import { giftCardCreateSchema } from "@/lib/validation";
import { generateCode, hashCode } from "@/lib/giftcard";
import { GiftCard } from "@/models/GiftCard";

export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  // codeHash is select:false, so it is never returned. Raw codes are not recoverable.
  const cards = await GiftCard.find().sort({ createdAt: -1 }).limit(300).lean();
  return Response.json({ cards });
}

export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const parsed = giftCardCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid gift card" }, { status: 400 });

  const cents = Math.round(parsed.data.amount * 100);
  const created: { code: string; last4: string; amountCents: number }[] = [];
  for (let i = 0; i < parsed.data.quantity; i++) {
    const code = generateCode();
    await GiftCard.create({
      codeHash: hashCode(code),
      last4: code.slice(-4),
      label: parsed.data.label,
      initialCents: cents,
      balanceCents: cents,
      expiresAt: parsed.data.expiresAt,
    });
    created.push({ code, last4: code.slice(-4), amountCents: cents });
  }
  // The only moment the full code is ever visible. It is not stored or emailed.
  return Response.json({ created }, { status: 201 });
}
