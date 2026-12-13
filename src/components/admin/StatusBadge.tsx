const COLORS: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-800",
  delivered: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  unfulfilled: "bg-amber-100 text-amber-800",
  processing: "bg-sky-100 text-sky-800",
  shipped: "bg-sky-100 text-sky-800",
  failed: "bg-red-100 text-red-800",
  cancelled: "bg-slate-200 text-slate-700",
  refunded: "bg-violet-100 text-violet-800",
};

export function StatusBadge({ value }: { value: string }) {
  return <span className={`badge ${COLORS[value] ?? "bg-slate-100 text-slate-700"}`}>{value}</span>;
}
