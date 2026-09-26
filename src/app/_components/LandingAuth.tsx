"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";

export function LandingHeroCTA() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-16 w-56 bg-white/10 animate-pulse rounded-full"></div>;

  return isAuthenticated ? (
    <Button
      onClick={() => router.push("/dashboard")}
      variant="teal-internity"
      size="lg"
      className="group relative inline-flex items-center justify-center gap-3 font-bold hover:scale-105 transition-all duration-300 shadow-xl shadow-teal-internity/30"
    >
      <span className="text-lg tracking-tight">Buka Dashboard</span> 
      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
        <ArrowRight size={18} className="text-white" />
      </div>
    </Button>
  ) : (
    <Button
      onClick={() => router.push("/login")}
      variant="teal-internity"
      size="lg"
      className="group relative inline-flex items-center justify-center gap-3 font-bold hover:scale-105 transition-all duration-300 shadow-xl shadow-teal-internity/30"
    >
      <span className="text-lg tracking-tight">Mulai Sekarang</span>
      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
        <ArrowRight size={18} className="text-white" />
      </div>
    </Button>
  );
}

export function LandingNavAuth() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-12 w-32 bg-slate-200 animate-pulse rounded-full"></div>;

  return isAuthenticated ? (
    <Button
      onClick={() => router.push("/dashboard")}
      variant="gradient"
      size="lg"
      className="inline-flex items-center justify-center hover:scale-105 transition-all duration-300"
    >
      Buka Dashboard
    </Button>
  ) : (
    <Button
      onClick={() => router.push("/login")}
      variant="gradient"
      size="lg"
      className="inline-flex items-center justify-center hover:scale-105 transition-all duration-300"
    >
      Mulai Sekarang
    </Button>
  );
}
