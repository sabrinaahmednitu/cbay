import { guardAdmin } from "@/lib/admin-guard";
import { productInputSchema } from "@/lib/validation";
import { uniqueSlug } from "@/lib/slug";
import { Product } from "@/models/Product";
import { Order } from "@/models/Order";
import { productDocFromInput } from "@/lib/product-mapper";

type Ctx = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[a-f\d]{24}$/i.test(id);

export async function GET(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const product = await Product.findById(id).lean();
  if (!product) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ product });
}

export async function PUT(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid product", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const update: Record<string, unknown> = productDocFromInput(parsed.data);
  if (parsed.data.slug) update.slug = await uniqueSlug(parsed.data.slug, id);
  const product = await Product.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true }).lean();
  if (!product) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ product });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Not found" }, { status: 404 });
  // Products with orders are kept (order history references them); just hide them.
  const hasOrders = await Order.exists({ "items.product": id });
  if (hasOrders) {
    await Product.updateOne({ _id: id }, { $set: { available: false } });
    return Response.json({ deleted: false, archived: true, message: "Product has orders, so it was marked unavailable instead of deleted." });
  }
  await Product.deleteOne({ _id: id });
  return Response.json({ deleted: true });
}
