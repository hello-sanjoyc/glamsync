import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/dashboard", "GlamSync Dashboard", "Manage appointments, clients and business records in the GlamSync studio workspace.", false);
export default function DashboardLayout({ children }: { children: React.ReactNode }) { return <DashboardShell>{children}</DashboardShell>; }
