import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  await connectDB();
  const p = await Product.findById(id).lean();
  if (!p) notFound();

  const initial: ProductFormValues = {
    title: p.title, subtitle: p.subtitle ?? "", condition: p.condition ?? "", conditionNote: p.conditionNote ?? "",
    price: (p.priceCents / 100).toFixed(2), shippingPrice: ((p.shipping?.costCents ?? 0) / 100).toFixed(2),
    stock: String(p.stock), available: p.available, images: p.images ?? [], categoryPath: (p.categoryPath ?? []).join(" > "),
    sellerName: p.seller?.name ?? "", sellerFeedbackCount: String(p.seller?.feedbackCount ?? 0), sellerPositivePercent: String(p.seller?.positivePercent ?? 100),
    memberBadge: p.memberBadge ?? "", watchers: String(p.watchers ?? 0), viewedPerHour: String(p.viewedPerHour ?? 0),
    shippingEstimate: p.shipping?.estimate ?? "", shippingLocation: p.shipping?.location ?? "", shipsTo: p.shipping?.shipsTo ?? "",
    deliveryDays: String(p.shipping?.deliveryDays ?? 5),
    paymentsInfo: p.paymentsInfo ?? "", returnsInfo: p.returnsInfo ?? "", coverageInfo: p.coverageInfo ?? "",
    sellerNotes: p.sellerNotes ?? "", description: p.description ?? "",
    specifics: (p.specifics ?? []).map((s) => ({ label: s.label ?? "", value: s.value ?? "" })),
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold">Edit product</h1>
      <ProductForm id={id} initial={initial} />
    </div>
  );
}
