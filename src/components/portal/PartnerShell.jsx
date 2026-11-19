"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Briefcase, LogOut, Building2 } from "lucide-react";
import RequireRole from "./RequireRole";
import { useSession } from "@/context/SessionContext";

// Chrome for the hiring-partner portal (/partner). Light theme, single top bar —
// the dashboard itself holds the tabs. Kept separate from the student/admin
// shells so a partner session never mixes with them.
function PartnerChrome({ subtitle, children }) {
  const router = useRouter();
  const { user, logout } = useSession();

  const handleLogout = () => {
    logout();
    router.replace("/partner/login");
  };

  return (
    <div className="admin-shell min-h-screen bg-gray-50 text-gray-800" style={{ "--fg-rgb": "31,41,55" }}>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-[0_1px_12px_-4px_rgba(0,0,0,0.08)]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-[66px] flex items-center gap-4">
          <Link href="/partner/dashboard" className="flex items-center gap-2.5 shrink-0">
            <Image src="/assets/logo_black.png" alt="Nuvosid" width={132} height={34} unoptimized className="h-8 w-auto object-contain" priority />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#db254f] bg-rose-50 border border-rose-100 rounded-full px-2.5 py-1">
              <Briefcase size={12} /> Hiring Partner
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 bg-gray-50 border border-gray-200 rounded-full pl-2 pr-3.5 py-1.5">
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#db254f] to-[#e56b85] flex items-center justify-center text-white text-sm font-bold shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : <Building2 size={15} />}
              </span>
              <span className="text-sm font-semibold text-gray-800 max-w-[12rem] truncate">{user?.name || "Company"}</span>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white hover:border-[#db254f]/40 hover:text-[#db254f] text-gray-600 px-4 py-2 text-sm font-semibold transition"
            >
              <LogOut size={15} /> <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">{children}</main>
    </div>
  );
}

export default function PartnerShell({ subtitle, children }) {
  return (
    <RequireRole role="partner" loginPath="/partner/login" theme="light">
      <PartnerChrome subtitle={subtitle}>{children}</PartnerChrome>
    </RequireRole>
  );
}
