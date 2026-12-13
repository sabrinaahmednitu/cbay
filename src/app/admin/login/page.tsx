import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Admin sign in" };

async function login(formData: FormData) {
  "use server";
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/admin",
    });
  } catch (err) {
    if (err instanceof AuthError) redirect("/admin/login?error=1");
    throw err; // lets the successful-login redirect through
  }
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-sand px-4">
      <form action={login} className="card w-full max-w-sm space-y-4 p-6">
        <Logo size={36} href={null} />
        <h1 className="text-[20px] font-extrabold">Admin sign in</h1>
        <div>
          <label htmlFor="email" className="mb-1 block text-[13px] font-semibold">Email</label>
          <input id="email" name="email" type="email" required autoComplete="username" className="field" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-[13px] font-semibold">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="current-password" className="field" />
        </div>
        {error && <p role="alert" className="text-[13px] text-danger">Incorrect email or password, or too many attempts. Try again later.</p>}
        <button className="btn btn-primary w-full" type="submit">Sign in</button>
      </form>
    </main>
  );
}
