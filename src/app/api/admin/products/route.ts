import { guardAdmin } from "@/lib/admin-guard";
import { productInputSchema } from "@/lib/validation";
import { uniqueSlug } from "@/lib/slug";
import { Product } from "@/models/Product";
import { productDocFromInput } from "@/lib/product-mapper";

export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const products = await Product.find().sort({ createdAt: -1 }).lean();
  return Response.json({ products });
}

export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid product", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const slug = await uniqueSlug(parsed.data.slug || parsed.data.title);
  const product = await Product.create({ ...productDocFromInput(parsed.data), slug });
  return Response.json({ product }, { status: 201 });
}
