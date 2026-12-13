import { connectDB } from "./db";
import { Product } from "@/models/Product";

export type PublicProduct = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  condition: string;
  conditionNote: string;
  priceCents: number;
  currency: string;
  images: string[];
  categoryPath: string[];
  seller: { name: string; feedbackCount: number; positivePercent: number };
  memberBadge: string;
  watchers: number;
  viewedPerHour: number;
  shipping: { costCents: number; estimate: string; location: string; shipsTo: string; deliveryDays: number };
  paymentsInfo: string;
  returnsInfo: string;
  coverageInfo: string;
  description: string;
  sellerNotes: string;
  specifics: { label: string; value: string }[];
  stock: number;
  available: boolean;
};

type Raw = Awaited<ReturnType<typeof rawBySlug>>;
async function rawBySlug(slug: string) {
  await connectDB();
  return Product.findOne({ slug }).lean();
}

function toPublic(p: NonNullable<Raw>): PublicProduct {
  return {
    id: String(p._id),
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle ?? "",
    condition: p.condition ?? "Used",
    conditionNote: p.conditionNote ?? "",
    priceCents: p.priceCents,
    currency: p.currency,
    images: p.images ?? [],
    categoryPath: p.categoryPath ?? [],
    seller: { name: p.seller?.name ?? "", feedbackCount: p.seller?.feedbackCount ?? 0, positivePercent: p.seller?.positivePercent ?? 100 },
    memberBadge: p.memberBadge ?? "",
    watchers: p.watchers ?? 0,
    viewedPerHour: p.viewedPerHour ?? 0,
    shipping: {
      costCents: p.shipping?.costCents ?? 0,
      estimate: p.shipping?.estimate ?? "",
      location: p.shipping?.location ?? "",
      shipsTo: p.shipping?.shipsTo ?? "",
      deliveryDays: p.shipping?.deliveryDays ?? 5,
    },
    paymentsInfo: p.paymentsInfo ?? "",
    returnsInfo: p.returnsInfo ?? "",
    coverageInfo: p.coverageInfo ?? "",
    description: p.description ?? "",
    sellerNotes: p.sellerNotes ?? "",
    specifics: (p.specifics ?? []).map((s) => ({ label: s.label ?? "", value: s.value ?? "" })),
    stock: p.stock,
    available: p.available,
  };
}

export async function getProductBySlug(slug: string) {
  const p = await rawBySlug(slug);
  return p ? toPublic(p) : null;
}

export async function listProducts(q?: string) {
  await connectDB();
  const filter: Record<string, unknown> = { available: true };
  if (q?.trim()) filter.$text = { $search: q.trim().slice(0, 80) };
  const items = await Product.find(filter).sort({ createdAt: -1 }).limit(48).lean();
  return items.map(toPublic);
}
