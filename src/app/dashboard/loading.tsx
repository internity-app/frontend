import React from "react";
import { RefreshCw } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center space-y-3">
      <RefreshCw size={32} className="text-zinc-400 animate-spin" />
      <span className="text-sm font-bold text-zinc-500">Memuat halaman dashboard...</span>
    </div>
  );
}
