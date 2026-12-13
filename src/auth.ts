import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { Admin } from "@/models/Admin";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

// Pre-computed hash so unknown emails take the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/admin/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        // 8 attempts / 15 min per email
        if (!rateLimit(`login:${email}`, 8, 15 * 60_000).ok) return null;

        await connectDB();
        const admin = await Admin.findOne({ email }).select("+passwordHash");
        const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
        if (!admin || !admin.active || !ok) return null;

        admin.lastLoginAt = new Date();
        await admin.save();
        return { id: String(admin._id), email: admin.email, name: admin.name, role: admin.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? "admin";
        token.uid = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string; id?: string }).role = token.role as string;
        (session.user as { role?: string; id?: string }).id = token.uid as string;
      }
      return session;
    },
  },
});
