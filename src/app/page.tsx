"use client";

import Link from "next/link";
import { ArrowRight, Book, MapPin, Building } from "lucide-react";
import Image from "next/image";
import { useAuthStore } from "@/stores/useAuthStore";

export default function Home() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="relative min-h-screen w-full flex flex-col font-sans overflow-hidden bg-white">
      
      <nav className="relative z-50 bg-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Image src="/InternityLogoWhiteBG.svg" alt="Logo Internity" width={24} height={24} className="h-6 w-auto rounded-sm" />
              <span className="text-xl font-extrabold tracking-tight text-navy-internity">Internity</span>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-500">
              <Link href="#fitur" className="hover:text-navy-internity transition-colors">Fitur</Link>
              <Link href="#" className="hover:text-navy-internity transition-colors">Panduan Pengguna</Link>
            </div>
          </div>
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="px-4 py-2 text-sm font-bold bg-teal-internity text-white rounded-sm hover:bg-teal-hover-internity transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-bold bg-teal-internity text-white rounded-sm hover:bg-teal-hover-internity transition-colors"
            >
              Portal Login
            </Link>
          )}
        </div>
        </div>
      </nav>

      <div className="relative w-full border-b border-slate-200" style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #E8F5F6 50%, #D4EEF0 100%)' }}>
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 70% at 50% 40%, rgba(15, 131, 137, 0.14) 0%, transparent 70%)' }}></div>
        <div className="absolute inset-0 pointer-events-none"
             style={{
               backgroundImage: `linear-gradient(to right, rgba(15, 131, 137, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 131, 137, 0.05) 1px, transparent 1px)`,
               backgroundSize: '28px 28px',
               maskImage: 'radial-gradient(ellipse 80% 70% at 50% 50%, #000 50%, transparent 100%)',
               WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 50%, #000 50%, transparent 100%)'
             }}>
        </div>
        
        <main className="relative z-10 flex flex-col items-center text-center px-6 pt-27 pb-30 max-w-7xl mx-auto space-y-9">
          <div className="space-y-4 max-w-130">
            <h1 className="text-[clamp(1.75rem,5vw,3rem)] font-extrabold tracking-[-0.03em] leading-[1.15] text-navy-internity mb-4">
              Jurnal PKL <span className="text-teal-internity">Digital</span>
            </h1>

            <p className="text-[clamp(0.875rem,2vw,1rem)] leading-[1.6] text-slate-500 font-medium mx-auto">
              Platform manajemen Praktek Kerja Lapangan terintegrasi. Mencatat laporan harian, absensi berbasis geolokasi, hingga evaluasi langsung.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-2">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="px-6 py-3.5 text-sm font-bold bg-teal-internity text-white rounded-sm hover:bg-teal-hover-internity transition-all flex items-center gap-2"
              >
                Masuk Dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-6 py-3.5 text-sm font-bold bg-teal-internity text-white rounded-sm hover:bg-teal-hover-internity transition-all flex items-center gap-2"
              >
                Portal Login <ArrowRight size={18} />
              </Link>
            )}
            <a href="#fitur" className="px-6 py-3.5 text-sm font-bold rounded-sm border flex items-center gap-2 transition-all bg-white border-slate-200 text-slate-500 hover:bg-slate-50">
              <Book size={18} /> Pelajari Lebih Lanjut
            </a>
          </div>
        </main>
      </div>

      <section id="fitur" className="relative z-10 py-24 px-6 bg-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#F3F6F7_0%,#ffffff_80%)] -z-10"></div>
        
        <div className="max-w-7xl mx-auto text-center space-y-4 mb-16 relative">
          <h4 className="inline-block px-4 py-1.5 rounded-full bg-teal-internity/10 text-teal-internity text-xs font-extrabold tracking-[0.15em] uppercase mb-2">Fitur Unggulan</h4>
          <h2 className="text-3xl md:text-4xl font-extrabold text-navy-internity">
            Semua yang kamu butuhkan, <br className="hidden md:block" /> dalam satu platform
          </h2>
          <p className="text-base max-w-2xl mx-auto font-medium text-slate-500">
            Internity menyederhanakan seluruh proses PKL, mulai dari pencatatan jurnal, presensi, hingga monitoring dalam satu ekosistem digital.
          </p>
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-left relative z-10">
          <div className="group p-8 rounded-sm bg-white border border-slate-200/50 shadow-[0_2px_20px_rgb(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(15,131,137,0.15)] hover:border-teal-internity/20">
            <div className="w-14 h-14 bg-teal-internity/10 rounded-sm flex items-center justify-center text-teal-internity mb-6 transition-transform duration-300 group-hover:scale-110 group-hover:bg-teal-internity group-hover:text-white shadow-sm">
              <MapPin size={26} strokeWidth={2.5} />
            </div>
            <h3 className="font-bold text-xl mb-3 text-navy-internity transition-colors group-hover:text-teal-internity">Absensi Geofencing</h3>
            <p className="text-sm leading-relaxed text-slate-500">Pencatatan kehadiran siswa secara presisi yang divalidasi dengan radius lokasi perusahaan menggunakan teknologi geolokasi mutakhir.</p>
          </div>
          
          <div className="group p-8 rounded-sm bg-white border border-slate-200/50 shadow-[0_2px_20px_rgb(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(6,24,43,0.15)] hover:border-navy-internity/20">
            <div className="w-14 h-14 bg-navy-internity rounded-sm flex items-center justify-center text-white mb-6 transition-transform duration-300 group-hover:scale-110 shadow-sm">
              <Book size={26} strokeWidth={2.5} />
            </div>
            <h3 className="font-bold text-xl mb-3 text-navy-internity transition-colors group-hover:text-navy-internity">Jurnal Harian Digital</h3>
            <p className="text-sm leading-relaxed text-slate-500">Pelaporan aktivitas harian terstruktur yang terintegrasi langsung dengan dashboard pembimbing industri untuk persetujuan cepat.</p>
          </div>
          
          <div className="group p-8 rounded-sm bg-white border border-slate-200/50 shadow-[0_2px_20px_rgb(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(15,131,137,0.15)] hover:border-teal-internity/20">
            <div className="w-14 h-14 bg-teal-internity/10 rounded-sm flex items-center justify-center text-teal-internity mb-6 transition-transform duration-300 group-hover:scale-110 group-hover:bg-teal-internity group-hover:text-white shadow-sm">
              <Building size={26} strokeWidth={2.5} />
            </div>
            <h3 className="font-bold text-xl mb-3 text-navy-internity transition-colors group-hover:text-teal-internity">Kemitraan DUDI</h3>
            <p className="text-sm leading-relaxed text-slate-500">Kolaborasi transparan dan pemantauan kinerja siswa secara komprehensif oleh perwakilan industri dan pembimbing sekolah.</p>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-slate-200 bg-white py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium text-slate-500">
          <p>© {new Date().getFullYear()} SMK Negeri 1 Cibinong. Hak Cipta Dilindungi Undang-Undang.</p>
          <p>Sistem Informasi Praktek Kerja Lapangan Internity</p>
        </div>
      </footer>
    </div>
  );
}
