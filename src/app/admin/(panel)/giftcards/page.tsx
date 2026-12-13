import { connectDB } from "@/lib/db";
import { GiftCard } from "@/models/GiftCard";
import { GiftCardManager } from "@/components/admin/GiftCardManager";

export const metadata = { title: "Gift cards" };

export default async function GiftCardsPage() {
  await connectDB();
  const docs = await GiftCard.find().sort({ createdAt: -1 }).limit(300).lean();
  const cards = docs.map((c) => ({
    id: String(c._id),
    last4: c.last4,
    label: c.label ?? "",
    initialCents: c.initialCents,
    balanceCents: c.balanceCents,
    active: c.active,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    redemptions: c.redemptions.map((r) => ({
      orderNumber: r.orderNumber ?? "",
      amountCents: r.amountCents,
      status: r.status ?? "reserved",
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    })),
  }));
  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold">CBAY gift cards</h1>
      <GiftCardManager cards={cards} />
    </div>
  );
}
