import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAdminUser } from "@/lib/admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-gradient-dark">
      <div className="border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/admin/notes" className="text-white font-semibold">
            Admin
          </Link>
          <Link href="/admin/notes" className="text-slate-400 hover:text-slate-200 text-sm">
            Notes
          </Link>
        </div>
        <Link href="/dashboard" className="text-slate-500 hover:text-slate-300 text-sm">
          Back to app
        </Link>
      </div>
      <main className="p-6">{children}</main>
    </div>
  );
}
