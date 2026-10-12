<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import CertificateCard from './_components/CertificateCard.vue';
import { useStudentCertificatesQuery } from '@/hooks/Student/Certificates/certificate.queries';
import { Award, ChevronLeft, ChevronRight, Loader2 } from 'lucide-vue-next';
import type { StudentCertificateFilters } from '@/types/Student/Certificates/certificate';

const authStore = useAuthStore();
// Akun wali dapat memiliki beberapa anak, jadi nama siswa ditampilkan di kartu
const isGuardian = computed(() => authStore.hasRoleType('Guardian'));

const PER_PAGE = 12;
const page = ref(1);
const filters = computed<StudentCertificateFilters>(() => ({ page: page.value, per_page: PER_PAGE }));

const { data, isLoading, isFetching } = useStudentCertificatesQuery(filters);
const certificates = computed(() => data.value?.data?.data ?? []);
const lastPage = computed(() => data.value?.data?.meta?.last_page ?? 1);
const total = computed(() => data.value?.data?.meta?.total ?? 0);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Sertifikat PKL"
      :subtitle="isGuardian ? 'Sertifikat PKL anak Anda yang sudah diterbitkan.' : 'Sertifikat sekolah dan industri Anda yang sudah diterbitkan.'"
      :icon="Award"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="certificates.length === 0" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 px-6 text-center shadow-sm">
      <div class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Award class="w-7 h-7" />
      </div>
      <p class="font-bold text-navy-internity">Belum ada sertifikat</p>
      <p class="max-w-sm text-sm text-slate-500">
        Sertifikat akan muncul di sini setelah diterbitkan dan ditandatangani oleh sekolah atau diunggah oleh perusahaan.
      </p>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" :class="{ 'opacity-60': isFetching }">
        <CertificateCard v-for="certificate in certificates" :key="certificate.id" :certificate="certificate" :show-student="isGuardian" />
      </div>

      <div v-if="lastPage > 1" class="flex items-center justify-between gap-3 text-sm text-slate-600">
        <span>{{ total }} sertifikat</span>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="icon" title="Halaman sebelumnya" :disabled="page <= 1" @click="page -= 1">
            <ChevronLeft class="w-4 h-4" />
          </Button>
          <span>Halaman {{ page }} dari {{ lastPage }}</span>
          <Button variant="outline" size="icon" title="Halaman berikutnya" :disabled="page >= lastPage" @click="page += 1">
            <ChevronRight class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </template>
  </div>
</template>
