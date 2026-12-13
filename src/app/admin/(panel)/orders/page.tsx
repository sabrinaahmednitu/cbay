import { OrdersTable } from "@/components/admin/OrdersTable";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold">Orders</h1>
      <OrdersTable />
    </div>
  );
}
