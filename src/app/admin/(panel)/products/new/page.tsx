import { EMPTY_PRODUCT, ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default function NewProduct() {
  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold">Add product</h1>
      <ProductForm initial={EMPTY_PRODUCT} />
    </div>
  );
}
