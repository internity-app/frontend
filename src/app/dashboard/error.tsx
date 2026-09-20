"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex h-[80vh] w-full flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-300">
      <div className="rounded-full bg-red-100 p-4 dark:bg-red-900/30 mb-4">
        <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
      </div>
      <h2 className="text-2xl font-bold tracking-tight mb-2">Terjadi Kesalahan di Modul Ini</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Kami mengalami kendala teknis saat memuat komponen ini. Anda bisa mencoba memuat ulang halaman atau menavigasi ke menu lain.
      </p>
      <div className="flex items-center gap-4">
        <Button onClick={() => window.location.reload()} variant="outline">
          Muat Ulang Layar
        </Button>
        <Button onClick={() => reset()} variant="teal-internity">
          Coba Lagi
        </Button>
      </div>
    </div>
  );
}

