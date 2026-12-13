import { guardAdmin } from "@/lib/admin-guard";
import { giftCardUpdateSchema } from "@/lib/validation";
import { GiftCard } from "@/models/GiftCard";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = giftCardUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid update" }, { status: 400 });

  const set: Record<string, unknown> = {};
  if (typeof parsed.data.active === "boolean") set.active = parsed.data.active;
  if (parsed.data.adjustBalance !== undefined) set.balanceCents = Math.round(parsed.data.adjustBalance * 100);
  if (!Object.keys(set).length) return Response.json({ error: "Nothing to update" }, { status: 400 });

  const card = await GiftCard.findByIdAndUpdate(id, { $set: set }, { new: true }).lean();
  if (!card) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ card });
}
