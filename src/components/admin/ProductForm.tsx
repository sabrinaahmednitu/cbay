"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload, Loader2 } from "lucide-react";

export type ProductFormValues = {
  title: string; subtitle: string; condition: string; conditionNote: string;
  price: string; shippingPrice: string; stock: string; available: boolean;
  images: string[]; categoryPath: string;
  sellerName: string; sellerFeedbackCount: string; sellerPositivePercent: string;
  memberBadge: string; watchers: string; viewedPerHour: string;
  shippingEstimate: string; shippingLocation: string; shipsTo: string; deliveryDays: string;
  paymentsInfo: string; returnsInfo: string; coverageInfo: string;
  sellerNotes: string; description: string;
  specifics: { label: string; value: string }[];
};

export const EMPTY_PRODUCT: ProductFormValues = {
  title: "", subtitle: "", condition: "Used", conditionNote: "", price: "", shippingPrice: "0", stock: "1", available: true,
  images: [], categoryPath: "", sellerName: "cbay-seller", sellerFeedbackCount: "0", sellerPositivePercent: "100",
  memberBadge: "Longtime", watchers: "0", viewedPerHour: "0",
  shippingEstimate: "Estimated delivery time 2-4 business days.", shippingLocation: "", shipsTo: "United States", deliveryDays: "5",
  paymentsInfo: "", returnsInfo: "", coverageInfo: "", sellerNotes: "", description: "", specifics: [],
};

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1 block text-[13px] font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function ProductForm({ id, initial }: { id?: string; initial: ProductFormValues }) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValues>(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const txt = (k: keyof ProductFormValues) => ({
    className: "field",
    value: v[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) return setError(data.error ?? "Upload failed");
    set("images", [...v.images, ...data.urls]);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...v,
      price: v.price,
      categoryPath: v.categoryPath.split(">").map((s) => s.trim()).filter(Boolean),
      specifics: v.specifics.filter((s) => s.label.trim() && s.value.trim()),
    };
    const res = await fetch(id ? `/api/admin/products/${id}` : "/api/admin/products", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      const first = data.fields ? Object.entries(data.fields as Record<string, string[]>)[0] : null;
      return setError(first ? `${first[0]}: ${first[1][0]}` : data.error ?? "Could not save");
    }
    router.push("/admin/products");
    router.refresh();
  }

  async function remove() {
    if (!id || !confirm("Delete this product? Products with orders are archived instead.")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (data.message) alert(data.message);
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Title" wide><input required {...txt("title")} /></Field>
        <Field label="Subtitle" wide><input {...txt("subtitle")} /></Field>
        <Field label="Price (USD)"><input required type="number" step="0.01" min="0" {...txt("price")} /></Field>
        <Field label="Shipping price (USD, 0 = free)"><input type="number" step="0.01" min="0" {...txt("shippingPrice")} /></Field>
        <Field label="Condition"><input {...txt("condition")} /></Field>
        <Field label="Stock"><input type="number" min="0" {...txt("stock")} /></Field>
        <Field label="Condition note" wide><input {...txt("conditionNote")} /></Field>
        <Field label="Category path (separate with >)" wide><input placeholder="Sporting Goods > Cycling > Bicycles" {...txt("categoryPath")} /></Field>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={v.available} onChange={(e) => set("available", e.target.checked)} /> Available for purchase
        </label>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">Images</h2>
        <ul className="mb-3 flex flex-wrap gap-3">
          {v.images.map((src, i) => (
            <li key={src} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Product ${i + 1}`} className="h-20 w-24 rounded border border-line object-cover" />
              <button type="button" aria-label="Remove image" onClick={() => set("images", v.images.filter((x) => x !== src))} className="absolute -right-2 -top-2 rounded-full bg-danger p-1 text-white"><Trash2 size={12} /></button>
              {i === 0 && <span className="absolute bottom-0 left-0 rounded-tr bg-teal px-1 text-[10px] text-white">Main</span>}
            </li>
          ))}
        </ul>
        <label className="btn btn-ghost btn-sm cursor-pointer">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Upload images
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(e) => upload(e.target.files)} />
        </label>
        <p className="mt-2 text-[12px] text-muted">JPG, PNG, WebP or GIF, up to 5 MB each. The first image is the main photo.</p>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Seller &amp; shipping</h2>
        <Field label="Seller name"><input {...txt("sellerName")} /></Field>
        <Field label="Member badge"><input {...txt("memberBadge")} /></Field>
        <Field label="Seller feedback count"><input type="number" min="0" {...txt("sellerFeedbackCount")} /></Field>
        <Field label="Positive feedback %"><input type="number" min="0" max="100" {...txt("sellerPositivePercent")} /></Field>
        <Field label="Watchers"><input type="number" min="0" {...txt("watchers")} /></Field>
        <Field label="Viewed per hour"><input type="number" min="0" {...txt("viewedPerHour")} /></Field>
        <Field label="Delivery estimate text" wide><input {...txt("shippingEstimate")} /></Field>
        <Field label="Item location"><input {...txt("shippingLocation")} /></Field>
        <Field label="Ships to"><input {...txt("shipsTo")} /></Field>
        <Field label="Delivery days (for checkout date)"><input type="number" min="0" {...txt("deliveryDays")} /></Field>
        <Field label="Payments info" wide><input {...txt("paymentsInfo")} /></Field>
        <Field label="Returns info" wide><input {...txt("returnsInfo")} /></Field>
        <Field label="Coverage info" wide><input {...txt("coverageInfo")} /></Field>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">Specifications</h2>
        <div className="space-y-2">
          {v.specifics.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input className="field" aria-label="Label" placeholder="Label (e.g. Frame Size)" value={s.label} onChange={(e) => set("specifics", v.specifics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input className="field" aria-label="Value" placeholder="Value (e.g. Large)" value={s.value} onChange={(e) => set("specifics", v.specifics.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
              <button type="button" aria-label="Remove row" className="btn btn-ghost btn-sm" onClick={() => set("specifics", v.specifics.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => set("specifics", [...v.specifics, { label: "", value: "" }])}><Plus size={14} /> Add specification</button>
      </section>

      <section className="card grid gap-4 p-5">
        <Field label="Seller notes (shown in Item specifics)"><textarea rows={2} {...txt("sellerNotes")} className="field h-auto py-2" /></Field>
        <Field label="Description (plain text)"><textarea rows={8} {...txt("description")} className="field h-auto py-2" /></Field>
      </section>

      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" disabled={busy} type="submit">{busy ? "Saving…" : id ? "Save changes" : "Create product"}</button>
        {id && <button type="button" className="btn btn-danger" onClick={remove}>Delete</button>}
      </div>
    </form>
  );
}
