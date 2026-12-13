"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Revenue over the last 30 days">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e6b66" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0e6b66" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#dfe5ea" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#5d6b7a" }} interval={4} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#5d6b7a" }} tickFormatter={(v) => `$${v}`} width={52} tickLine={false} axisLine={false} />
          <Tooltip formatter={(v) => [`$${Number(v).toFixed(2)}`, "Revenue"]} />
          <Area type="monotone" dataKey="revenue" stroke="#0e6b66" strokeWidth={2} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
