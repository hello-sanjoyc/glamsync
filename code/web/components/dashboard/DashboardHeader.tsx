"use client";
import { Bell, ChevronDown, Menu, Search, Settings } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Dropdown } from "@/components/ui/Dropdown";
import { useAuthStore } from "@/lib/auth";
export function DashboardHeader({ onMenu }: { onMenu: () => void }) {
  const user = useAuthStore((state) => state.user);
  const name = user?.fullName ?? "there";
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#f0e6e9] bg-[#fffdfd]/95 px-4 backdrop-blur-xl sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button aria-label="Open sidebar" onClick={onMenu} className="rounded-lg p-2 hover:bg-blush lg:hidden">
          <Menu size={20} />
        </button>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 rounded-xl border border-[#efe6e8] bg-white px-3 py-2 md:flex">
          <Search size={16} className="text-plumSoft" />
          <input
            aria-label="Search workspace"
            placeholder="Search anything..."
            className="w-37 bg-transparent text-sm outline-none xl:w-55"
          />
        </div>
        <Dropdown
          label="Notifications"
          trigger={
            <span className="relative block rounded-full p-2 hover:bg-blush">
              <Bell size={19} />
              <span className="absolute right-1.5 top-1 h-1.5 w-1.5 rounded-full bg-rosePrimary" />
            </span>
          }
        >
          <p className="px-3 py-2 text-xs text-plumMuted">You’re all caught up.</p>
        </Dropdown>
        <Dropdown
          label="Profile menu"
          trigger={
            <span className="flex items-center gap-2">
              <Avatar name={name} size="sm" />
              <ChevronDown size={13} className="hidden text-plumSoft sm:block" />
            </span>
          }
        >
          <div className="px-3 py-2 text-xs font-semibold">{name}</div>
          <Link href="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-blush">
            <Settings size={15} />
            Settings
          </Link>
        </Dropdown>
      </div>
    </header>
  );
}
