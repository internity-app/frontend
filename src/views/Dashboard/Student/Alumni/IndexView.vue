<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import { Badge } from '@/components/ui/badge';
import TracerStudyForm from './_components/TracerStudyForm.vue';
import CertificateCard from '@/views/Dashboard/Student/Certificates/_components/CertificateCard.vue';
import { useAlumniCertificatesQuery, useAlumniProfileQuery, useLatestTracerQuery } from '@/hooks/Student/Alumni/alumni.queries';
import { useSubmitAlumniTracerMutation } from '@/hooks/Student/Alumni/alumni.mutations';
import { Award, CheckCircle2, ClipboardList, GraduationCap, Info, Loader2 } from '@lucide/vue';
import { formatDateLong } from '@/lib/date';
import { ALUMNI_CAREER_STATUS_VARIANTS } from '@/types/Student/Alumni/alumni';
import type { AlumniCareerStatus, StoreAlumniTracerPayload } from '@/types/Student/Alumni/alumni';

type AlumniTab = 'tracer' | 'certificates';

const { t, te } = useI18n();
const authStore = useAuthStore();

const studentStatusLabel = (status: string) => {
  const key = `studentServices.alumni.studentStatus.${status}`;
  return te(key) ? t(key) : status;
};
const careerStatusLabel = (status: AlumniCareerStatus) => {
  const key = `studentServices.alumni.careerStatus.${status}`;
  return te(key) ? t(key) : status;
};

const canReadCertificates = computed(() => authStore.hasPermission('certificates:read'));
const activeTab = useTabQuery<AlumniTab>(() => (canReadCertificates.value ? ['tracer', 'certificates'] : ['tracer']));

const tabs = computed(() => [
  { key: 'tracer' as const, label: t('studentServices.alumni.index.tabs.tracer'), icon: ClipboardList },
  { key: 'certificates' as const, label: t('studentServices.alumni.index.tabs.certificates'), icon: Award },
]);

const { data: profileData, isLoading: isLoadingProfile } = useAlumniProfileQuery();
const { data: tracerData, isLoading: isLoadingTracer } = useLatestTracerQuery();
const shouldLoadCertificates = computed(() => canReadCertificates.value && activeTab.value === 'certificates');
const { data: certificatesData, isLoading: isLoadingCertificates } = useAlumniCertificatesQuery(shouldLoadCertificates);
const { mutate: submitTracer, isPending } = useSubmitAlumniTracerMutation();

const profile = computed(() => profileData.value?.data ?? null);
const latestTracer = computed(() => tracerData.value?.data ?? null);
const certificates = computed(() => certificatesData.value?.data ?? []);

const isAlumni = computed(() => profile.value?.status === 'Alumni');
const canSubmit = computed(() => isAlumni.value && authStore.hasPermission('tracer-study:create'));

const handleSubmit = (payload: StoreAlumniTracerPayload) => {
  submitTracer(payload);
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentServices.alumni.index.title')"
      :subtitle="t('studentServices.alumni.index.subtitle')"
      :icon="GraduationCap"
    />

    <div v-if="isLoadingProfile" class="flex justify-center rounded-2xl border border-slate-200 bg-white p-12">
      <Loader2 class="size-8 animate-spin text-teal-internity" />
    </div>

    <template v-else-if="profile">
      <section class="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div class="sm:col-span-2">
          <p class="text-xs text-slate-500">{{ t('studentServices.alumni.index.name') }}</p>
          <p class="text-lg font-bold text-navy-internity">{{ profile.full_name || '-' }}</p>
          <div class="mt-1 flex flex-col gap-0.5">
            <p class="flex gap-1.5 text-xs">
              <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
              <span class="text-slate-600">{{ profile.nis || '-' }}</span>
            </p>
            <p class="flex min-w-0 gap-1.5 text-xs">
              <span class="shrink-0 text-slate-400">{{ t('studentServices.alumni.index.email') }}</span>
              <span class="min-w-0 break-words text-slate-600">{{ profile.email || '-' }}</span>
            </p>
          </div>
        </div>
        <div class="space-y-3">
          <div>
            <p class="text-xs text-slate-500">{{ t('ui.studentIdentity.class') }}</p>
            <p class="font-semibold text-slate-700">{{ profile.class_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('ui.studentIdentity.major') }}</p>
            <p class="font-semibold text-slate-700">{{ profile.major_name || '-' }}</p>
          </div>
        </div>
        <div class="space-y-1">
          <p class="text-xs text-slate-500">{{ t('studentServices.alumni.index.status') }}</p>
          <Badge :variant="isAlumni ? 'success' : 'neutralSoft'">{{ studentStatusLabel(profile.status) }}</Badge>
          <p class="text-xs text-slate-500">
            {{ t('studentServices.alumni.index.placements', { count: profile.placements_count }) }} &middot; {{ profile.academic_year || t('studentServices.alumni.index.academicYearFallback') }}
          </p>
        </div>
      </section>

      <div v-if="canReadCertificates" class="rounded-2xl border border-slate-200 bg-white p-4">
        <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
      </div>

      <div
        v-if="activeTab === 'tracer'"
        class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
      >
        <div v-if="!isAlumni" class="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <Info class="size-5 shrink-0 text-blue-600" />
          <i18n-t keypath="studentServices.alumni.index.notAlumni" tag="p" scope="global">
            <template #status>
              <span class="font-bold">{{ studentStatusLabel(profile.status) }}</span>
            </template>
          </i18n-t>
        </div>

        <section class="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <h2 class="text-lg font-bold text-navy-internity">{{ t('studentServices.alumni.index.tracerTitle') }}</h2>
            <p class="text-sm text-slate-500">{{ t('studentServices.alumni.index.tracerSubtitle') }}</p>
          </div>

          <div v-if="latestTracer" class="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm">
            <CheckCircle2 class="size-5 shrink-0 text-teal-internity" />
            <div class="space-y-2">
              <p class="font-bold text-navy-internity">
                {{ t('studentServices.alumni.index.lastFilled', { date: formatDateLong(latestTracer.submitted_at ?? latestTracer.created_at) }) }}
              </p>
              <ul class="space-y-1.5">
                <li v-for="condition in latestTracer.conditions" :key="condition.id" class="flex flex-wrap items-center gap-2">
                  <Badge :variant="ALUMNI_CAREER_STATUS_VARIANTS[condition.career_status]">{{ careerStatusLabel(condition.career_status) }}</Badge>
                  <span v-if="condition.institution_name" class="text-teal-950">
                    {{ condition.institution_name }}{{ condition.position_or_major ? ` · ${condition.position_or_major}` : '' }}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div v-if="isLoadingTracer" class="flex justify-center py-6">
            <Loader2 class="size-6 animate-spin text-teal-internity" />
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
      </div>

      <section
        v-else-if="canReadCertificates"
        class="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
      >
        <div>
          <h2 class="text-lg font-bold text-navy-internity">{{ t('studentServices.alumni.index.certificatesTitle') }}</h2>
          <p class="text-sm text-slate-500">{{ t('studentServices.alumni.index.certificatesSubtitle') }}</p>
        </div>

        <div v-if="isLoadingCertificates" class="flex justify-center py-8">
          <Loader2 class="size-6 animate-spin text-teal-internity" />
        </div>
        <p v-else-if="certificates.length === 0" class="rounded-xl border border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
          {{ t('studentServices.alumni.index.noCertificates') }}
        </p>
        <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <CertificateCard v-for="certificate in certificates" :key="certificate.id" :certificate="certificate" />
        </div>
      </section>
    </template>
  </div>
</template>
