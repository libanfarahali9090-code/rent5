import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
