"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useEffect, useState } from "react";

export function LandingHeroCTA() {
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-16 w-56 bg-white/10 animate-pulse rounded-full"></div>;

  return isAuthenticated ? (
    <Link
      href="/dashboard"
      className="group relative inline-flex h-16 items-center justify-center gap-3 px-8 font-bold bg-teal-400 text-navy-internity rounded-full hover:bg-teal-300 hover:scale-105 transition-all duration-300 shadow-xl shadow-teal-400/30"
    >
      <span className="text-lg tracking-tight">Buka Dashboard</span> 
      <div className="w-8 h-8 rounded-full bg-navy-internity/10 flex items-center justify-center group-hover:translate-x-1 transition-transform">
        <ArrowRight size={18} className="text-navy-internity" />
      </div>
    </Link>
  ) : (
    <Link
      href="/login"
      className="group relative inline-flex h-16 items-center justify-center gap-3 px-8 font-bold bg-teal-400 text-navy-internity rounded-full hover:bg-teal-300 hover:scale-105 transition-all duration-300 shadow-xl shadow-teal-400/30"
    >
      <span className="text-lg tracking-tight">Mulai Sekarang</span>
      <div className="w-8 h-8 rounded-full bg-navy-internity/10 flex items-center justify-center group-hover:translate-x-1 transition-transform">
        <ArrowRight size={18} className="text-navy-internity" />
      </div>
    </Link>
  );
}

export function LandingNavAuth() {
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-12 w-32 bg-slate-200 animate-pulse rounded-full"></div>;

  return isAuthenticated ? (
    <Link
      href="/dashboard"
      className="inline-flex h-12 items-center justify-center px-6 text-sm font-bold bg-navy-internity text-white rounded-full hover:bg-navy-hover-internity hover:scale-105 transition-all duration-300"
    >
      Dashboard
    </Link>
  ) : (
    <Link
      href="/login"
      className="inline-flex h-12 items-center justify-center px-6 text-sm font-bold bg-navy-internity text-white rounded-full hover:bg-navy-hover-internity hover:scale-105 transition-all duration-300"
    >
      Masuk Portal
    </Link>
  );
}
