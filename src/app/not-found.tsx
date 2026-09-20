import Link from "next/link";
import { FileQuestion, ArrowLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center font-sans">
      <div className="rounded-sm border border-slate-200 bg-white p-8 shadow-sm max-w-md w-full space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-sm bg-teal-internity/10 text-teal-internity border border-teal-internity/20">
          <FileQuestion size={28} />
        </div>
        
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-internity">Error 404</span>
          <h1 className="text-xl font-bold text-navy-internity">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-slate-500 leading-normal">
            Halaman yang Anda tuju tidak tersedia, telah dipindahkan, atau tautan yang Anda masukkan salah.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-teal-internity text-white font-bold text-sm hover:bg-teal-hover-internity transition cursor-pointer"
          >
            <Home size={16} />
            Ke Dashboard
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-slate-200 bg-white text-navy-internity font-semibold text-sm hover:bg-slate-50 transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            Halaman Utama
          </Link>
        </div>
      </div>
    </div>
  );
}
