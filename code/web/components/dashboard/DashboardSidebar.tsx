"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarCheck, CalendarDays, CreditCard, LayoutDashboard, LogOut, Megaphone, Package, Scissors, Settings, Star, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { signOutEverywhere, useAuthStore } from "@/lib/auth";
import { getStoredBusinessId } from "@/lib/api-client";

const navigation = [
  { label: "Dashboard",    href: "/dashboard",    icon: LayoutDashboard },
  { label: "Appointments", href: "/appointments",  icon: CalendarCheck },
  { label: "Calendar",     href: "/calendar",      icon: CalendarDays },
  { label: "Clients",      href: "/clients",       icon: Users },
  { label: "Services",     href: "/services",      icon: Scissors },
  { label: "Packages",     href: "/packages",      icon: Package },
  { label: "Payments",     href: "/payments",      icon: CreditCard },
  { label: "Marketing",    href: "/marketing",     icon: Megaphone },
  { label: "Reviews",      href: "/reviews",       icon: Star },
  { label: "Settings",     href: "/settings",      icon: Settings },
];

export function DashboardSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const business = useAuthStore((state) => state.business);
  const name = user?.fullName ?? "there";
  const hasBusinessProfile = Boolean(getStoredBusinessId());

  const logout = () => {
    // Revoke the refresh token server-side so it cannot outlive the sign-out
    // (it is otherwise valid for 30 days). Navigation is not blocked on it.
    void signOutEverywhere();
    router.replace("/login");
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-[#251820]/45 transition lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-65 flex-col border-r border-[#f0e6e8] bg-[#fffcfc] p-4 transition-transform lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-8 flex items-center justify-between px-3 pt-3">
          <Link href="/" className="flex items-center gap-2" onClick={onClose}>
            <BrandLogo className="w-[174px]" priority />
          </Link>
          <button aria-label="Close menu" className="lg:hidden" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {!hasBusinessProfile && (
          <div className="mx-3 mb-4 rounded-xl bg-[#fff4f6] px-3 py-2.5 text-xs leading-5 text-roseDark">
            Complete your <strong>Business Profile</strong> in Settings to unlock all features.
          </div>
        )}

        <div className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[.18em] text-plumSoft">Workspace</div>
        <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 overflow-y-auto">
          {navigation.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            const isSettings = href === "/settings";
            const locked = !hasBusinessProfile && !isSettings;

            if (locked) {
              return (
                <span
                  key={href}
                  title="Complete your business profile first"
                  className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-plumSoft/50 select-none"
                >
                  <Icon size={18} />
                  {label}
                </span>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? "bg-[#f9e6ed] text-roseDark" : "text-plumMuted hover:bg-[#fcf1f4] hover:text-roseDark"}`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-[#f0e7ea] pt-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#fff5f7] p-3">
            <Avatar name={name} size="sm" />
            <span className="min-w-0">
              <strong className="block truncate text-xs">{name}</strong>
              <small className="text-[10px] text-plumSoft">{business?.role ?? "Team member"}</small>
            </span>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-plumMuted hover:bg-[#fff0f2] hover:text-roseDark"
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
