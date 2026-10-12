<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Badge } from '@/components/ui/badge';
import TracerStudyForm from './_components/TracerStudyForm.vue';
import CertificateCard from '@/views/Dashboard/Student/Certificates/_components/CertificateCard.vue';
import { useAlumniCertificatesQuery, useAlumniProfileQuery, useLatestTracerQuery } from '@/hooks/Student/Alumni/alumni.queries';
import { useSubmitAlumniTracerMutation } from '@/hooks/Student/Alumni/alumni.mutations';
import { Award, GraduationCap, Info, Loader2, CheckCircle2 } from 'lucide-vue-next';
import { CAREER_STATUS_LABELS, STUDENT_STATUS_LABELS } from '@/types/Student/Alumni/alumni';
import type { StoreAlumniTracerPayload } from '@/types/Student/Alumni/alumni';

const authStore = useAuthStore();

const { data: profileData, isLoading: isLoadingProfile } = useAlumniProfileQuery();
const { data: tracerData, isLoading: isLoadingTracer } = useLatestTracerQuery();
const canReadCertificates = computed(() => authStore.hasPermission('certificates:read'));
const { data: certificatesData, isLoading: isLoadingCertificates } = useAlumniCertificatesQuery(canReadCertificates);
const { mutate: submitTracer, isPending } = useSubmitAlumniTracerMutation();

const profile = computed(() => profileData.value?.data ?? null);
const latestTracer = computed(() => tracerData.value?.data ?? null);
const certificates = computed(() => certificatesData.value?.data ?? []);

// Backend hanya menerima tracer study dari siswa berstatus Alumni
const isAlumni = computed(() => profile.value?.status === 'Alumni');
const canSubmit = computed(() => isAlumni.value && authStore.hasPermission('tracer-study:create'));

const formatDateTime = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-';

const handleSubmit = (payload: StoreAlumniTracerPayload) => {
  submitTracer(payload);
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Portal Alumni"
      subtitle="Ringkasan PKL Anda, sertifikat, dan tracer study untuk membantu sekolah memetakan karier alumni."
      :icon="GraduationCap"
    />

    <div v-if="isLoadingProfile" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else-if="profile">
      <div v-if="!isAlumni" class="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <Info class="w-5 h-5 shrink-0 text-blue-600" />
        <p>
          Status Anda saat ini <span class="font-bold">{{ STUDENT_STATUS_LABELS[profile.status] ?? profile.status }}</span>.
          Pengisian tracer study akan terbuka setelah sekolah menetapkan status Anda sebagai alumni.
        </p>
      </div>

      <!-- Profil -->
      <section class="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div class="sm:col-span-2">
          <p class="text-xs text-slate-500">Nama</p>
          <p class="text-lg font-bold text-navy-internity">{{ profile.full_name || '-' }}</p>
          <p class="text-xs text-slate-500">NIS {{ profile.nis || '-' }} &middot; {{ profile.email || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Kelas / Jurusan</p>
          <p class="font-semibold text-slate-700">{{ profile.class_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ profile.major_name || '-' }}</p>
        </div>
        <div class="space-y-1">
          <p class="text-xs text-slate-500">Status</p>
          <Badge :variant="isAlumni ? 'success' : 'secondary'">{{ STUDENT_STATUS_LABELS[profile.status] ?? profile.status }}</Badge>
          <p class="text-xs text-slate-500">{{ profile.placements_count }} penempatan &middot; {{ profile.academic_year || 'Tahun ajaran -' }}</p>
        </div>
      </section>

      <!-- Tracer study -->
      <section class="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 class="text-lg font-bold text-navy-internity">Tracer Study</h2>
          <p class="text-sm text-slate-500">Setiap pengiriman disimpan sebagai riwayat. Kirim pembaruan bila kegiatan Anda berubah.</p>
        </div>

        <div v-if="latestTracer" class="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm">
          <CheckCircle2 class="w-5 h-5 shrink-0 text-teal-internity" />
          <div class="space-y-0.5">
            <p class="font-bold text-navy-internity">
              Terakhir diisi {{ formatDateTime(latestTracer.submitted_at ?? latestTracer.created_at) }}:
              {{ latestTracer.career_status ? CAREER_STATUS_LABELS[latestTracer.career_status] : '-' }}
            </p>
            <p v-if="latestTracer.institution_name" class="text-slate-600">
              {{ latestTracer.institution_name }}{{ latestTracer.position_or_major ? ` · ${latestTracer.position_or_major}` : '' }}
            </p>
          </div>
        </div>

        <div v-if="isLoadingTracer" class="flex justify-center py-6">
          <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
        </div>
        <TracerStudyForm
          v-else
          :key="latestTracer?.id ?? 'new'"
          :initial="latestTracer"
          :disabled="!canSubmit"
          :is-pending="isPending"
          @submit="handleSubmit"
        />
      </section>

      <!-- Sertifikat -->
      <section v-if="canReadCertificates" class="space-y-4">
        <h2 class="flex items-center gap-2 text-lg font-bold text-navy-internity">
          <Award class="w-5 h-5 text-teal-internity" /> Sertifikat PKL
        </h2>

        <div v-if="isLoadingCertificates" class="flex justify-center p-8">
          <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
        </div>
        <p v-else-if="certificates.length === 0" class="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
          Belum ada sertifikat.
        </p>
        <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <CertificateCard v-for="certificate in certificates" :key="certificate.id" :certificate="certificate" />
        </div>
      </section>
    </template>
  </div>
</template>
