
import { RefreshCw } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center space-y-3">
      <RefreshCw size={32} className="text-text-muted animate-spin" />
      <span className="text-sm font-bold text-text-muted">Memuat halaman dashboard...</span>
    </div>
  );
}
