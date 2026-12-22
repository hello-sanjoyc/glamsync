"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { isAuthenticated, restoreSession } from "@/lib/auth";
import { getStoredBusinessId } from "@/lib/api-client";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Runs once on mount: validate token and rehydrate auth store.
  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    let cancelled = false;
    restoreSession().then((ok) => {
      if (cancelled) return;
      if (!ok) {
        router.replace("/login");
        return;
      }
      if (!getStoredBusinessId() && pathname !== "/settings") {
        router.replace("/settings");
        return;
      }
      setReady(true);
    });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — session restore only runs once on mount

  // After session is ready, guard business-id requirement on route changes.
  useEffect(() => {
    if (!ready) return;
    if (!getStoredBusinessId() && pathname !== "/settings") {
      router.replace("/settings");
    }
  }, [ready, pathname, router]);

  if (!ready)
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-rosePrimary">
        Opening your workspace…
      </div>
    );

  return (
    <div className="min-h-screen bg-[#fffafb] lg:flex">
      <DashboardSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-w-0 flex-1">
        <DashboardHeader onMenu={() => setMenuOpen(true)} />
        <main id="main-content" className="dashboard-page mx-auto max-w-[1500px] p-4 pb-12 sm:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
