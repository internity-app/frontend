import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Book, Check, ArrowUpRight } from "lucide-react";
import { LandingHeroCTA, LandingNavAuth } from "./_components/LandingAuth";

export const metadata: Metadata = {
   title: "Internity â€” Unleash Your PKL Potential",
   description:
      "Pantau kehadiran, jurnal harian, dan evaluasi siswa secara real-time dalam satu platform terpadu.",
   openGraph: {
      title: "Internity â€” Platform Manajemen PKL",
      description: "Platform manajemen PKL terintegrasi untuk sekolah dan DUDI.",
      type: "website",
   },
};

export default function LandingPage() {
   return (
      <div className="flex min-h-screen flex-col font-sans bg-background selection:bg-teal-internity/20 selection:text-navy-internity text-navy-internity overflow-x-hidden pb-32">
         {/* Navigation */}
         <header className="w-full relative z-50">
            <div className="mx-auto container flex h-24 items-center justify-between px-6 lg:px-10">
               <div className="flex items-center">
                  {/* <div className="h-10 w-10 overflow-hidden rounded-xl bg-navy-internity flex items-center justify-center p-2 shadow-lg shadow-navy-internity/20"> */}
                     <Image
                        src="/InternityLogoTransparant.svg"
                        alt="Logo Internity"
                        width={42}
                        height={42}
                        className="object-contain"
                     />
                  {/* </div> */}
                  <span className="text-xl font-extrabold tracking-tight">Internity</span>
               </div>

               <nav className="hidden md:flex items-center gap-10 bg-white px-8 py-4 rounded-full shadow-sm border border-slate-200/50">
                  <Link href="#fitur" className="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
                     Fitur Utama
                  </Link>
                  <Link href="#fakta" className="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
                     Dampak Terukur
                  </Link>
               </nav>

               <LandingNavAuth />
            </div>
         </header>

         <main className="flex-1 w-full mx-auto container px-4 md:px-8 mt-4">
            {/* Hero Section */}
            <section className="relative w-full bg-navy-internity rounded-3xl overflow-hidden flex flex-col lg:flex-row items-center p-8 md:p-16 lg:p-20 gap-12 lg:gap-20 shadow-2xl shadow-navy-internity/20">
               {/* Abstract Glows inside Hero */}
               <div className="absolute -top-1/4 -left-1/4 w-full max-w-xl aspect-square bg-teal-internity/20 blur-3xl rounded-full pointer-events-none"></div>
               <div className="absolute -bottom-1/4 -right-1/4 w-full max-w-lg aspect-square bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>

               {/* Left: Typography */}
               <div className="relative z-10 w-full lg:w-1/2 flex flex-col items-start gap-8">
                  <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tighter text-white leading-none">
                     Unlock Your <br />
                     <span className="text-transparent bg-clip-text bg-linear-to-r from-teal-internity to-teal-dark-internity">
                        School Potential.
                     </span>
                  </h1>

                  <p className="text-lg md:text-xl text-white/70 max-w-lg leading-relaxed font-medium">
                     Internity memberdayakan perjalanan Praktek Kerja Lapangan siswa dengan integrasi geolokasi, jurnal cerdas, dan sinkronisasi industri.
                  </p>

                  <div className="pt-4 flex flex-col sm:flex-row items-center gap-6">
                     <LandingHeroCTA />
                     <div className="flex items-center gap-3">
                        <div className="flex -space-x-3">
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <div className="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-200 overflow-hidden relative"><img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4" alt="user" className="w-full h-full object-cover" /></div>
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <div className="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-300 overflow-hidden relative"><img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede" alt="user" className="w-full h-full object-cover" /></div>
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <div className="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-400 overflow-hidden relative"><img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Mimi&backgroundColor=ffd5dc" alt="user" className="w-full h-full object-cover" /></div>
                        </div>
                        <span className="text-white/80 text-sm font-medium"><strong className="text-white">10K+</strong> Terhubung</span>
                     </div>
                  </div>
               </div>

               {/* Right: Floating UI / Visual */}
               <div className="relative z-10 w-full lg:w-1/2 min-h-96 flex items-center justify-center">

                  {/* Floating App Phone Frame or Large Card */}
                  <div className="relative w-72 bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-white/10 z-20 transform -rotate-2 hover:rotate-0 transition-transform duration-700">
                     {/* App Header */}
                     <div className="bg-teal-internity text-white p-6 pb-8 relative rounded-b-3xl">
                        <div className="flex justify-between items-center mb-6">
                           <div className="font-bold text-lg tracking-tight">Hari Ini</div>
                           <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                              <div className="w-2 h-2 rounded-full bg-teal-internity"></div>
                           </div>
                        </div>
                        <div className="text-3xl font-extrabold mb-1 tracking-tight">07:45 AM</div>
                        <div className="text-teal-100 text-sm font-medium">Radius 50m Valid</div>
                     </div>
                     {/* App Content */}
                     <div className="p-6 space-y-4">
                        <div className="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center">
                           <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 shrink-0">
                              <Book size={20} />
                           </div>
                           <div className="space-y-2 flex-1">
                              <div className="w-2/3 h-3 bg-slate-200 rounded-full"></div>
                              <div className="w-1/2 h-3 bg-slate-200 rounded-full"></div>
                           </div>
                        </div>
                        <div className="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center mb-6">
                           <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
                              <MapPin size={20} />
                           </div>
                           <div className="space-y-2 flex-1">
                              <div className="w-3/4 h-3 bg-slate-200 rounded-full"></div>
                              <div className="w-1/3 h-3 bg-slate-200 rounded-full"></div>
                           </div>
                        </div>
                        <div className="w-full h-12 bg-navy-internity rounded-xl flex items-center justify-center text-white font-bold text-sm">
                           Check-out Sekarang
                        </div>
                     </div>
                  </div>

                  {/* Small Floating Accent Card */}
                  <div className="absolute bottom-10 left-0 bg-white rounded-2xl p-4 shadow-xl z-30 flex items-center gap-4 animate-bounce transform rotate-3">
                     <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 shrink-0">
                        <Check size={24} strokeWidth={3} />
                     </div>
                     <div>
                        <p className="text-navy-internity font-extrabold tracking-tight">Jurnal Disetujui</p>
                        <p className="text-slate-500 text-xs font-semibold">Oleh Pembimbing</p>
                     </div>
                  </div>
               </div>
            </section>

            {/* Feature Bento Section */}
            <section id="fitur" className="py-24 space-y-16">
               {/* Section Header */}
               <div className="max-w-3xl">
                  <h2 className="text-4xl md:text-5xl font-extrabold tracking-tighter text-navy-internity mb-6 leading-tight">
                     Dashboard Responsif Dan<br className="hidden md:block" />Performa Tanpa Batas
                  </h2>
                  <p className="text-lg text-slate-500 font-medium leading-relaxed">
                     Kami bangga menjadi aplikasi manajemen sekolah yang mengedepankan efisiensi. Didesain secara spesifik untuk mengatasi kekacauan rekapitulasi data magang konvensional.
                  </p>
               </div>

               {/* Bento Layout */}
               <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                  {/* Big Dark Card (Left) */}
                  <div className="lg:col-span-7 bg-navy-internity rounded-3xl p-8 sm:p-10 lg:p-14 text-white flex flex-col justify-between overflow-hidden relative group shadow-xl min-h-96">
                     <div className="relative z-10 max-w-lg mb-12">
                        <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md">
                           <MapPin className="text-teal-internity" size={28} />
                        </div>
                        <h3 className="text-3xl lg:text-4xl font-extrabold tracking-tight mb-4 leading-tight">
                           Absensi Presisi<br />dengan Geofencing
                        </h3>
                        <p className="text-white/70 text-lg font-medium leading-relaxed">
                           Siswa hanya dapat mengisi absen saat berada di dalam radius industri yang telah ditentukan. Validasi lokasi akurat, langsung dari device mereka.
                        </p>
                     </div>

                     {/* Graphics inside left card */}
                     <div className="absolute right-0 bottom-0 w-3/4 h-2/3 translate-x-10 translate-y-10 group-hover:translate-x-4 group-hover:translate-y-4 transition-transform duration-700">
                        <div className="w-full h-full bg-slate-800 rounded-tl-3xl border-t-8 border-l-8 border-slate-700/50 p-6 flex flex-col gap-4 shadow-2xl relative overflow-hidden">
                           <div className="absolute top-0 right-0 w-32 h-32 bg-teal-internity/20 blur-3xl rounded-full"></div>
                           <div className="w-full h-32 bg-slate-900 rounded-xl relative overflow-hidden shrink-0">
                              <div className="absolute top-1/2 left-1/2 w-32 h-32 bg-teal-internity/30 rounded-full -translate-x-1/2 -translate-y-1/2 border border-teal-internity/50 flex items-center justify-center">
                                 <div className="w-4 h-4 bg-teal-internity rounded-full shadow-lg shadow-teal-internity"></div>
                              </div>
                           </div>
                           <div className="w-3/4 h-6 bg-slate-700 rounded-md"></div>
                           <div className="w-1/2 h-6 bg-slate-700 rounded-md"></div>
                        </div>
                     </div>
                  </div>

                  {/* Light Vertical Card (Right) */}
                  <div className="lg:col-span-5 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col relative overflow-hidden group min-h-96">
                     <h3 className="text-3xl font-extrabold tracking-tight text-navy-internity mb-4">
                        100+
                     </h3>
                     <p className="text-slate-800 font-bold text-lg mb-2">Kriteria Penilaian</p>
                     <p className="text-slate-500 font-medium leading-relaxed mb-10">
                        Kustomisasi kriteria penilaian PKL tanpa batas. Dari teknis hingga kepribadian, semua bisa diadaptasi sesuai standar DUDI.
                     </p>

                     <div className="mt-auto space-y-4 relative z-10 w-full transform group-hover:-translate-y-2 transition-transform duration-500">
                        <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                           <span className="font-bold text-navy-internity text-sm">Disiplin Kerja</span>
                           <div className="flex gap-1"><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-slate-200 rounded-full"></span></div>
                        </div>
                        <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                           <span className="font-bold text-navy-internity text-sm">Pemecahan Masalah</span>
                           <div className="flex gap-1"><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-teal-internity rounded-full"></span><span className="w-3 h-3 bg-slate-200 rounded-full"></span><span className="w-3 h-3 bg-slate-200 rounded-full"></span></div>
                        </div>
                     </div>
                  </div>

                  {/* Light Horizontal Card (Full Width Bottom) - Redesigned to be clean and readable */}
                  <div className="lg:col-span-12 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col md:flex-row items-center justify-between gap-12 group">
                     <div className="w-full md:w-1/2 max-w-xl">
                        <h3 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-navy-internity mb-6 leading-tight">
                           Jurnal Harian Digital,<br />Bebas Kertas.
                        </h3>
                        <p className="text-slate-500 text-lg font-medium leading-relaxed mb-8">
                           Siswa melapor. Guru memantau. DUDI memvalidasi. Alur komunikasi 3 arah yang mulus memastikan kompetensi siswa terpantau setiap harinya.
                        </p>
                        <Link href="#fitur" className="inline-flex items-center gap-2 font-bold text-teal-internity hover:text-teal-dark-internity transition-colors">
                           Eksplorasi Jurnal <ArrowUpRight size={20} />
                        </Link>
                     </div>

                     <div className="w-full md:w-1/2 bg-slate-50 rounded-3xl p-8 border border-slate-100 flex flex-col gap-4 transform group-hover:-translate-x-2 transition-transform duration-500">
                        <div className="flex items-center justify-between mb-2">
                           <span className="font-bold text-navy-internity text-lg tracking-tight">Aktivitas Terbaru</span>
                        </div>
                        {/* Item 1 */}
                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                           <div className="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                              <Check size={24} strokeWidth={2.5} />
                           </div>
                           <div>
                              <p className="font-bold text-navy-internity">Maintenance Server</p>
                              <p className="text-sm text-slate-500 mt-1 font-medium">Disetujui oleh Supervisor â€¢ 2 jam lalu</p>
                           </div>
                        </div>
                        {/* Item 2 */}
                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                           <div className="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                              <Check size={24} strokeWidth={2.5} />
                           </div>
                           <div>
                              <p className="font-bold text-navy-internity">Setup Jaringan LAN</p>
                              <p className="text-sm text-slate-500 mt-1 font-medium">Disetujui oleh Supervisor â€¢ Kemarin</p>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </section>

            {/* Statistics Banner (Ref Img 1) */}
        <section id="fakta" className="py-24 border-t border-slate-200/50">
           <div className="text-center mb-16 px-4">
              <h3 className="text-2xl font-bold tracking-tight text-navy-internity">A few more facts about us in numbers</h3>
           </div>
           <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-6 md:gap-12 text-center md:divide-x divide-slate-200/50">
              <div className="px-2 md:px-6">
                 <div className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">12M+</div>
                 <div className="text-slate-500 font-bold text-xs md:text-sm">Jam Praktek Tercatat</div>
              </div>
              <div className="px-2 md:px-6">
                 <div className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">98%</div>
                 <div className="text-slate-500 font-bold text-xs md:text-sm">Validasi Otomatis</div>
              </div>
              <div className="px-2 md:px-6">
                 <div className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">1,500+</div>
                 <div className="text-slate-500 font-bold text-xs md:text-sm">Mitra Industri</div>
              </div>
              <div className="px-2 md:px-6">
                 <div className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">40+</div>
                 <div className="text-slate-500 font-bold text-xs md:text-sm">Sekolah Bergabung</div>
              </div>
           </div>
        </section>
         </main>

         {/* Footer */}
         <footer className="w-full bg-white border-t border-slate-200/60 mt-auto pt-16 pb-8">
            <div className="mx-auto container px-6 lg:px-10">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-16">
                  <div>
                     <div className="flex items-center gap-3 mb-4">
                        <div className="h-10 w-10 overflow-hidden rounded-xl bg-navy-internity flex items-center justify-center p-2">
                           <Image src="/InternityLogoWhiteBG.svg" alt="Logo Internity" width={24} height={24} className="object-contain" />
                        </div>
                        <span className="text-2xl font-extrabold tracking-tight">Internity</span>
                     </div>
                     <p className="text-slate-500 font-medium max-w-sm">Membangun ekosistem magang yang transparan, akurat, dan terukur untuk masa depan vokasi Indonesia.</p>
                  </div>

                  <div className="flex gap-8">
                     <div className="flex flex-col gap-4">
                        <div className="font-bold text-navy-internity">Platform</div>
                        <Link href="#fitur" className="text-sm font-medium text-slate-500 hover:text-teal-internity">Fitur</Link>
                        <Link href="#" className="text-sm font-medium text-slate-500 hover:text-teal-internity">Panduan</Link>
                     </div>
                     <div className="flex flex-col gap-4">
                        <div className="font-bold text-navy-internity">Legal</div>
                        <Link href="#" className="text-sm font-medium text-slate-500 hover:text-teal-internity">Privasi</Link>
                        <Link href="#" className="text-sm font-medium text-slate-500 hover:text-teal-internity">Ketentuan</Link>
                     </div>
                  </div>
               </div>

               <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-8 border-t border-slate-200/60 text-sm font-medium text-slate-400">
                  <p>&copy; {new Date().getFullYear()} SMK Negeri 1 Cibinong. All rights reserved.</p>
                  <div className="flex gap-6">
                     <Link href="#" className="hover:text-navy-internity">Twitter</Link>
                     <Link href="#" className="hover:text-navy-internity">LinkedIn</Link>
                     <Link href="#" className="hover:text-navy-internity">Instagram</Link>
                  </div>
               </div>
            </div>
         </footer>
      </div>
   );
}

