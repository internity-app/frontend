<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { MapPin, Check, ArrowUpRight,  } from 'lucide-vue-next'
</script>

<template>
<div class="flex min-h-screen flex-col font-sans bg-background selection:bg-teal-internity/20 selection:text-navy-internity text-navy-internity overflow-x-hidden pb-32">
         <!-- Navigation -->
         <header class="w-full relative z-50">
            <div class="mx-auto container flex h-24 items-center justify-between px-6 lg:px-10">
               <div class="flex items-center">
                  <!-- <div class="h-10 w-10 overflow-hidden rounded-xl bg-navy-internity flex items-center justify-center p-2 shadow-lg shadow-navy-internity/20"> -->
                     <img src="/InternityLogoTransparant.svg" alt="Logo Internity" class="w-11 h-11 object-contain" />
                  <!-- </div> -->
                  <span class="text-xl font-extrabold tracking-tight">Internity</span>
               </div>

               <nav class="hidden md:flex items-center gap-10 bg-white px-8 py-4 rounded-full shadow-sm border border-slate-200/50">
                  <a href="#fitur" class="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
                     Fitur Utama
                  </a>
                  <a href="#fakta" class="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
                     Dampak Terukur
                  </a>
               </nav>

               <div class="flex items-center gap-4"><RouterLink to="/login" class="bg-navy-internity text-white px-6 py-2.5 rounded-full font-bold text-sm hover:opacity-90 transition-opacity">Masuk</RouterLink></div>
            </div>
         </header>

         <main class="flex-1 w-full mx-auto container px-4 md:px-8 mt-4">
            <!-- Hero Section -->
            <section class="relative w-full bg-navy-internity rounded-3xl overflow-hidden flex flex-col lg:flex-row items-center p-8 md:p-16 lg:p-20 gap-12 lg:gap-20 shadow-2xl shadow-navy-internity/20">
               <!-- Abstract Glows inside Hero -->
               <div class="absolute -top-1/4 -left-1/4 w-full max-w-xl aspect-square bg-teal-internity/20 blur-3xl rounded-full pointer-events-none"></div>
               <div class="absolute -bottom-1/4 -right-1/4 w-full max-w-lg aspect-square bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>

               <!-- Left: Typography -->
               <div class="relative z-10 w-full lg:w-1/2 flex flex-col items-start gap-8">
                  <h1 class="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tighter text-white leading-none">
                     Unlock Your <br />
                     <span class="text-transparent bg-clip-text bg-linear-to-r from-teal-internity to-teal-dark-internity">
                        School Potential.
                     </span>
                  </h1>

                  <p class="text-lg md:text-xl text-white/70 max-w-lg leading-relaxed font-medium">
                     Internity memberdayakan perjalanan Praktek Kerja Lapangan siswa dengan integrasi geolokasi, jurnal cerdas, dan sinkronisasi industri.
                  </p>

                  <div class="pt-4 flex flex-col sm:flex-row items-center gap-6">
                     <LandingHeroCTA />
                     <div class="flex items-center gap-3">
                        <div class="flex -space-x-3">
                           <div class="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-200 overflow-hidden relative">
                              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4" alt="Image" class="object-contain" />
                           </div>
                           <div class="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-300 overflow-hidden relative">
                              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede" alt="Image" class="object-contain" />
                           </div>
                           <div class="w-10 h-10 rounded-full border-2 border-navy-internity bg-slate-400 overflow-hidden relative">
                              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Mimi&backgroundColor=ffd5dc" alt="Image" class="object-contain" />
                           </div>
                        </div>
                        <span class="text-white/80 text-sm font-medium"><strong class="text-white">10K+</strong> Terhubung</span>
                     </div>
                  </div>
               </div>

               <!-- Right: Floating UI / Visual -->
               <div class="relative z-10 w-full lg:w-1/2 min-h-96 flex items-center justify-center">

                  <!-- Floating App Phone Frame or Large Card -->
                  <div class="relative w-72 bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-white/10 z-20 transform -rotate-2 hover:rotate-0 transition-transform duration-700">
                     <!-- App Header -->
                     <div class="bg-teal-internity text-white p-6 pb-8 relative rounded-b-3xl">
                        <div class="flex justify-between items-center mb-6">
                           <div class="font-bold text-lg tracking-tight">Hari Ini</div>
                           <div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                              <div class="w-2 h-2 rounded-full bg-teal-internity"></div>
                           </div>
                        </div>
                        <div class="text-3xl font-extrabold mb-1 tracking-tight">07:45 AM</div>
                        <div class="text-teal-100 text-sm font-medium">Radius 50m Valid</div>
                     </div>
                     <!-- App Content -->
                     <div class="p-6 space-y-4">
                        <div class="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center">
                           <div class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 shrink-0">
                              <Book :size="20" />
                           </div>
                           <div class="space-y-2 flex-1">
                              <div class="w-2/3 h-3 bg-slate-200 rounded-full"></div>
                              <div class="w-1/2 h-3 bg-slate-200 rounded-full"></div>
                           </div>
                        </div>
                        <div class="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center mb-6">
                           <div class="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
                              <MapPin :size="20" />
                           </div>
                           <div class="space-y-2 flex-1">
                              <div class="w-3/4 h-3 bg-slate-200 rounded-full"></div>
                              <div class="w-1/3 h-3 bg-slate-200 rounded-full"></div>
                           </div>
                        </div>
                        <div class="w-full h-12 bg-navy-internity rounded-xl flex items-center justify-center text-white font-bold text-sm">
                           Check-out Sekarang
                        </div>
                     </div>
                  </div>

                  <!-- Small Floating Accent Card -->
                  <div class="absolute bottom-10 left-0 bg-white rounded-2xl p-4 shadow-xl z-30 flex items-center gap-4 animate-bounce transform rotate-3">
                     <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 shrink-0">
                        <Check :size="24" :stroke-width="3" />
                     </div>
                     <div>
                        <p class="text-navy-internity font-extrabold tracking-tight">Jurnal Disetujui</p>
                        <p class="text-slate-500 text-xs font-semibold">Oleh Pembimbing</p>
                     </div>
                  </div>
               </div>
            </section>

            <!-- Feature Bento Section -->
            <section id="fitur" class="py-24 space-y-16">
               <!-- Section Header -->
               <div class="max-w-3xl">
                  <h2 class="text-4xl md:text-5xl font-extrabold tracking-tighter text-navy-internity mb-6 leading-tight">
                     Dashboard Responsif Dan<br class="hidden md:block" />Performa Tanpa Batas
                  </h2>
                  <p class="text-lg text-slate-500 font-medium leading-relaxed">
                     Kami bangga menjadi aplikasi manajemen sekolah yang mengedepankan efisiensi. Didesain secara spesifik untuk mengatasi kekacauan rekapitulasi data magang konvensional.
                  </p>
               </div>

               <!-- Bento Layout -->
               <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">

                  <!-- Big Dark Card (Left) -->
                  <div class="lg:col-span-7 bg-navy-internity rounded-3xl p-8 sm:p-10 lg:p-14 text-white flex flex-col justify-between overflow-hidden relative group shadow-xl min-h-96">
                     <div class="relative z-10 max-w-lg mb-12">
                        <div class="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md">
                           <MapPin class="text-teal-internity" :size="28" />
                        </div>
                        <h3 class="text-3xl lg:text-4xl font-extrabold tracking-tight mb-4 leading-tight">
                           Absensi Presisi<br />dengan Geofencing
                        </h3>
                        <p class="text-white/70 text-lg font-medium leading-relaxed">
                           Siswa hanya dapat mengisi absen saat berada di dalam radius industri yang telah ditentukan. Validasi lokasi akurat, langsung dari device mereka.
                        </p>
                     </div>

                     <!-- Graphics inside left card -->
                     <div class="absolute right-0 bottom-0 w-3/4 h-2/3 translate-x-10 translate-y-10 group-hover:translate-x-4 group-hover:translate-y-4 transition-transform duration-700">
                        <div class="w-full h-full bg-slate-800 rounded-tl-3xl border-t-8 border-l-8 border-slate-700/50 p-6 flex flex-col gap-4 shadow-2xl relative overflow-hidden">
                           <div class="absolute top-0 right-0 w-32 h-32 bg-teal-internity/20 blur-3xl rounded-full"></div>
                           <div class="w-full h-32 bg-slate-900 rounded-xl relative overflow-hidden shrink-0">
                              <div class="absolute top-1/2 left-1/2 w-32 h-32 bg-teal-internity/30 rounded-full -translate-x-1/2 -translate-y-1/2 border border-teal-internity/50 flex items-center justify-center">
                                 <div class="w-4 h-4 bg-teal-internity rounded-full shadow-lg shadow-teal-internity"></div>
                              </div>
                           </div>
                           <div class="w-3/4 h-6 bg-slate-700 rounded-md"></div>
                           <div class="w-1/2 h-6 bg-slate-700 rounded-md"></div>
                        </div>
                     </div>
                  </div>

                  <!-- Light Vertical Card (Right) -->
                  <div class="lg:col-span-5 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col relative overflow-hidden group min-h-96">
                     <h3 class="text-3xl font-extrabold tracking-tight text-navy-internity mb-4">
                        100+
                     </h3>
                     <p class="text-slate-800 font-bold text-lg mb-2">Kriteria Penilaian</p>
                     <p class="text-slate-500 font-medium leading-relaxed mb-10">
                        Kustomisasi kriteria penilaian PKL tanpa batas. Dari teknis hingga kepribadian, semua bisa diadaptasi sesuai standar DUDI.
                     </p>

                     <div class="mt-auto space-y-4 relative z-10 w-full transform group-hover:-translate-y-2 transition-transform duration-500">
                        <div class="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                           <span class="font-bold text-navy-internity text-sm">Disiplin Kerja</span>
                           <div class="flex gap-1"><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-slate-200 rounded-full"></span></div>
                        </div>
                        <div class="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                           <span class="font-bold text-navy-internity text-sm">Pemecahan Masalah</span>
                           <div class="flex gap-1"><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-teal-internity rounded-full"></span><span class="w-3 h-3 bg-slate-200 rounded-full"></span><span class="w-3 h-3 bg-slate-200 rounded-full"></span></div>
                        </div>
                     </div>
                  </div>

                  <!-- Light Horizontal Card (Full Width Bottom) - Redesigned to be clean and readable -->
                  <div class="lg:col-span-12 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col md:flex-row items-center justify-between gap-12 group">
                     <div class="w-full md:w-1/2 max-w-xl">
                        <h3 class="text-3xl lg:text-4xl font-extrabold tracking-tight text-navy-internity mb-6 leading-tight">
                           Jurnal Harian Digital,<br />Bebas Kertas.
                        </h3>
                        <p class="text-slate-500 text-lg font-medium leading-relaxed mb-8">
                           Siswa melapor. Guru memantau. DUDI memvalidasi. Alur komunikasi 3 arah yang mulus memastikan kompetensi siswa terpantau setiap harinya.
                        </p>
                        <a href="#fitur" class="inline-flex items-center gap-2 font-bold text-teal-internity hover:text-teal-dark-internity transition-colors">
                           Eksplorasi Jurnal <ArrowUpRight :size="20" />
                        </a>
                     </div>

                     <div class="w-full md:w-1/2 bg-slate-50 rounded-3xl p-8 border border-slate-100 flex flex-col gap-4 transform group-hover:-translate-x-2 transition-transform duration-500">
                        <div class="flex items-center justify-between mb-2">
                           <span class="font-bold text-navy-internity text-lg tracking-tight">Aktivitas Terbaru</span>
                        </div>
                        <!-- Item 1 -->
                        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                           <div class="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                              <Check :size="24" :stroke-width="2.5" />
                           </div>
                           <div>
                              <p class="font-bold text-navy-internity">Maintenance Server</p>
                              <p class="text-sm text-slate-500 mt-1 font-medium">Disetujui oleh Supervisor 2 jam lalu</p>
                           </div>
                        </div>
                        <!-- Item 2 -->
                        <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                           <div class="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                              <Check :size="24" :stroke-width="2.5" />
                           </div>
                           <div>
                              <p class="font-bold text-navy-internity">Setup Jaringan LAN</p>
                              <p class="text-sm text-slate-500 mt-1 font-medium">Disetujui oleh Supervisor Kemarin</p>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </section>

            <!-- Statistics Banner (Ref Img 1) -->
        <section id="fakta" class="py-24 border-t border-slate-200/50">
           <div class="text-center mb-16 px-4">
              <h3 class="text-2xl font-bold tracking-tight text-navy-internity">A few more facts about us in numbers</h3>
           </div>
           <div class="grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-6 md:gap-12 text-center md:divide-x divide-slate-200/50">
              <div class="px-2 md:px-6">
                 <div class="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">12M+</div>
                 <div class="text-slate-500 font-bold text-xs md:text-sm">Jam Praktek Tercatat</div>
              </div>
              <div class="px-2 md:px-6">
                 <div class="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">98%</div>
                 <div class="text-slate-500 font-bold text-xs md:text-sm">Validasi Otomatis</div>
              </div>
              <div class="px-2 md:px-6">
                 <div class="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">1,500+</div>
                 <div class="text-slate-500 font-bold text-xs md:text-sm">Mitra Industri</div>
              </div>
              <div class="px-2 md:px-6">
                 <div class="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">40+</div>
                 <div class="text-slate-500 font-bold text-xs md:text-sm">Sekolah Bergabung</div>
              </div>
           </div>
        </section>
         </main>

         <!-- Footer -->
         <footer class="w-full bg-white border-t border-slate-200/60 mt-auto pt-16 pb-8">
            <div class="mx-auto container px-6 lg:px-10">
               <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-16">
                  <div>
                     <div class="flex items-center gap-3 mb-4">
                        <div class="h-10 w-10 overflow-hidden rounded-xl bg-navy-internity flex items-center justify-center p-2">
                           <img src="/InternityLogoWhiteBG.svg" alt="Image" class="object-contain" />
                        </div>
                        <span class="text-2xl font-extrabold tracking-tight">Internity</span>
                     </div>
                     <p class="text-slate-500 font-medium max-w-sm">Membangun ekosistem magang yang transparan, akurat, dan terukur untuk masa depan vokasi Indonesia.</p>
                  </div>

                  <div class="flex gap-8">
                     <div class="flex flex-col gap-4">
                        <div class="font-bold text-navy-internity">Platform</div>
                        <a href="#fitur" class="text-sm font-medium text-slate-500 hover:text-teal-internity">Fitur</a>
                        <a href="#" class="text-sm font-medium text-slate-500 hover:text-teal-internity">Panduan</a>
                        <RouterLink to="/changelog" class="text-sm font-medium text-slate-500 hover:text-teal-internity">Catatan Rilis</RouterLink>
                     </div>
                     <div class="flex flex-col gap-4">
                        <div class="font-bold text-navy-internity">Legal</div>
                        <RouterLink to="/legal/privacy-policy" class="text-sm font-medium text-slate-500 hover:text-teal-internity">Privasi</RouterLink>
                        <RouterLink to="/legal/terms-and-conditions" class="text-sm font-medium text-slate-500 hover:text-teal-internity">Ketentuan</RouterLink>
                     </div>
                  </div>
               </div>

               <div class="flex flex-col md:flex-row items-center justify-between gap-4 pt-8 border-t border-slate-200/60 text-sm font-medium text-slate-400">
                  <p>&copy; 2026 SMK Negeri 1 Cibinong. All rights reserved.</p>
                  <div class="flex gap-6">
                     <a href="#" class="hover:text-navy-internity">Twitter</a>
                     <a href="#" class="hover:text-navy-internity">LinkedIn</a>
                     <a href="#" class="hover:text-navy-internity">Instagram</a>
                  </div>
               </div>
            </div>
         </footer>
      </div>
</template>






