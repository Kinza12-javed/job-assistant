"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { API_URL } from "../lib/config";

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/jobs", label: "Search Jobs", icon: SearchIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
  { href: "/history", label: "History", icon: ClockIcon },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    router.push("/login");
  }

  return (
    <aside className="hidden md:flex md:flex-col w-64 shrink-0 bg-[#1F3D2B] text-white md:fixed md:inset-y-0 md:left-0 py-8 px-5 overflow-y-auto">
      <div className="flex items-center gap-2 px-2 mb-10">
        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center font-bold text-[#1F3D2B]">
          J
        </div>
        <span className="text-lg font-bold tracking-tight">JobAssist</span>
      </div>

      <p className="text-xs font-semibold text-white/40 uppercase tracking-wider px-2 mb-3">
        Menu
      </p>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                active ? "bg-white text-[#1F3D2B]" : "text-white/70"
              }`}
            >
              <Icon className="w-4.5 h-4.5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-8 px-2">
        <div className="h-px bg-white/10 mb-4" />
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors w-full mb-4"
        >
          <LogoutIcon className="w-4.5 h-4.5 shrink-0" />
          Logout
        </button>
        <p className="text-xs text-white/40 leading-relaxed">
          AI Job Application Assistant
        </p>
      </div>
    </aside>
  );
}
