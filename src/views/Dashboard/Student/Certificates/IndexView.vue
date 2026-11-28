<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import CertificateCard from './_components/CertificateCard.vue';
import { useStudentCertificatesQuery } from '@/hooks/Student/Certificates/certificate.queries';
import { Award, ChevronLeft, ChevronRight, Loader2 } from '@lucide/vue';
import type { StudentCertificateFilters } from '@/types/Student/Certificates/certificate';

const { t } = useI18n();
const authStore = useAuthStore();
const isGuardian = computed(() => authStore.hasRoleType('Guardian'));

const { pageIndex: page, perPage, handlePageChange } = usePagination(12);
const filters = computed<StudentCertificateFilters>(() => ({ page: page.value, per_page: perPage.value }));

const { data, isLoading, isFetching } = useStudentCertificatesQuery(filters);
const certificates = computed(() => data.value?.data?.data ?? []);
const lastPage = computed(() => data.value?.data?.meta?.last_page ?? 1);
const total = computed(() => data.value?.data?.meta?.total ?? 0);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentServices.certificates.index.title')"
      :subtitle="isGuardian ? t('studentServices.certificates.index.subtitleGuardian') : t('studentServices.certificates.index.subtitleStudent')"
      :icon="Award"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="certificates.length === 0" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 px-6 text-center shadow-sm">
      <div class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Award class="w-7 h-7" />
      </div>
      <p class="font-bold text-navy-internity">{{ t('studentServices.certificates.index.emptyTitle') }}</p>
      <p class="max-w-sm text-sm text-slate-500">
        {{ t('studentServices.certificates.index.emptyDescription') }}
      </p>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" :class="{ 'opacity-60': isFetching }">
        <CertificateCard v-for="certificate in certificates" :key="certificate.id" :certificate="certificate" :show-student="isGuardian" />
      </div>

      <div v-if="lastPage > 1" class="flex items-center justify-between gap-3 text-sm text-slate-600">
        <span>{{ t('studentServices.certificates.index.total', { count: total }) }}</span>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="icon" :title="t('studentServices.certificates.index.previousPage')" :disabled="page <= 1" @click="handlePageChange(page - 1)">
            <ChevronLeft class="w-4 h-4" />
          </Button>
          <span>{{ t('ui.table.page', { page, count: lastPage }) }}</span>
          <Button variant="outline" size="icon" :title="t('studentServices.certificates.index.nextPage')" :disabled="page >= lastPage" @click="handlePageChange(page + 1)">
            <ChevronRight class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </template>
  </div>
</template>
