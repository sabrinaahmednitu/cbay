import { connectDB } from "@/lib/db";
import { checkGiftCard } from "@/lib/giftcard";
import { clientIp, limitedResponse, rateLimit } from "@/lib/rate-limit";
import { giftCardValidateSchema } from "@/lib/validation";
import { Product } from "@/models/Product";

export async function POST(req: Request) {
  // Tight limit: stops anyone from brute-forcing gift card codes.
  const rl = rateLimit(`gc:${clientIp(req)}`, 10, 10 * 60_000);
  if (!rl.ok) return limitedResponse(rl.retryAfter);

  const body = await req.json().catch(() => null);
  const parsed = giftCardValidateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid gift card code" }, { status: 400 });
  }

  await connectDB();
  const product = await Product.findById(parsed.data.productId).lean();
  if (!product || !product.available) return Response.json({ error: "Product unavailable" }, { status: 404 });

  const check = await checkGiftCard(parsed.data.code);
  if (!check.ok) return Response.json({ error: check.error }, { status: 400 });

  const payable = product.priceCents * parsed.data.quantity + (product.shipping?.costCents ?? 0);
  const applied = Math.min(check.balanceCents, payable);
  // Balance of the card is intentionally not echoed beyond what is applied to this order.
  return Response.json({ valid: true, last4: check.last4, appliedCents: applied, remainingDueCents: payable - applied });
}
