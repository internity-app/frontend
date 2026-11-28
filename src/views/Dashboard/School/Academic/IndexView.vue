<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import { Calendar, CalendarDays, Clock } from '@lucide/vue';
import AcademicYearsTab from './_components/AcademicYearsTab.vue';
import InternshipPeriodsTab from './_components/InternshipPeriodsTab.vue';

type AcademicTab = 'academic_years' | 'internship_periods';

const { t } = useI18n();
const activeTab = useTabQuery<AcademicTab>(() => ['academic_years', 'internship_periods']);
const tabs = computed(() => [
  { key: 'academic_years' as const, label: t('schoolAcademic.academic.index.tabs.academicYears'), icon: CalendarDays },
  { key: 'internship_periods' as const, label: t('schoolAcademic.academic.index.tabs.internshipPeriods'), icon: Clock },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.academic.index.title')"
      :subtitle="t('schoolAcademic.academic.index.subtitle')"
      :icon="Calendar"
    />

    <div class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <AcademicYearsTab v-if="activeTab === 'academic_years'" />
    <InternshipPeriodsTab v-else />
  </div>
</template>
