import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard, Package, ReceiptText, Users, Gift, LogOut } from "lucide-react";
import { getAdmin } from "@/lib/admin-guard";
import { signOut } from "@/auth";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/giftcards", label: "Gift cards", icon: Gift },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Real authorization check on the server for every admin page render.
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  async function logout() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <div className="min-h-screen bg-sand md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-white p-4 md:min-h-screen md:border-b-0 md:border-r">
        <Logo size={32} href="/admin" />
        <nav className="mt-4 flex gap-1 overflow-x-auto md:flex-col" aria-label="Admin">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 font-semibold text-ink no-underline hover:bg-sand">
              <Icon size={16} /> {label}
            </Link>
          ))}
          <Link href="/" className="rounded-md px-3 py-2 text-muted no-underline hover:bg-sand">View store</Link>
        </nav>
        <form action={logout} className="mt-4">
          <p className="mb-2 truncate text-[12px] text-muted">{admin.email}</p>
          <button className="btn btn-ghost btn-sm w-full" type="submit"><LogOut size={14} /> Sign out</button>
        </form>
      </aside>
      <main className="min-w-0 p-4 sm:p-6">{children}</main>
    </div>
  );
}
