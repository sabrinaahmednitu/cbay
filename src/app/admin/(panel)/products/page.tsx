import Link from "next/link";
import { Plus } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { formatMoneyPlain } from "@/lib/money";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  await connectDB();
  const products = await Product.find().sort({ createdAt: -1 }).lean();
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-extrabold">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm"><Plus size={14} /> Add product</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead className="text-muted"><tr><th className="p-3">Product</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={String(p._id)} className="border-t border-line">
                <td className="flex items-center gap-3 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.images[0] ? <img src={p.images[0]} alt="" className="h-10 w-14 rounded object-cover" /> : <div className="h-10 w-14 rounded bg-sand" />}
                  <span className="font-semibold">{p.title}</span>
                </td>
                <td>{formatMoneyPlain(p.priceCents, p.currency)}</td>
                <td>{p.stock}</td>
                <td><span className={`badge ${p.available ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{p.available ? "available" : "hidden"}</span></td>
                <td className="pr-3 text-right"><Link href={`/admin/products/${p._id}`}>Edit</Link> · <Link href={`/item/${p.slug}`}>View</Link></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">No products yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
