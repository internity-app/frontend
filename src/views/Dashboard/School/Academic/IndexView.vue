<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { Calendar } from 'lucide-vue-next';
import AcademicYearsTab from './_components/AcademicYearsTab.vue';
import InternshipPeriodsTab from './_components/InternshipPeriodsTab.vue';

const { t } = useI18n();
const activeTab = useTabQuery<'academic_years' | 'internship_periods'>(() => ['academic_years', 'internship_periods']);
const tabs = computed(() => [
  { key: 'academic_years' as const, label: t('schoolAcademic.academic.index.tabs.academicYears') },
  { key: 'internship_periods' as const, label: t('schoolAcademic.academic.index.tabs.internshipPeriods') },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.academic.index.title')"
      :subtitle="t('schoolAcademic.academic.index.subtitle')"
      :icon="Calendar"
    />

    <PageTabs v-model="activeTab" :tabs="tabs" class="rounded-lg bg-white px-4 pt-4 shadow-sm" />

    <div v-if="activeTab === 'academic_years'" class="animate-in fade-in zoom-in-95 duration-300">
      <AcademicYearsTab />
    </div>
    <div v-if="activeTab === 'internship_periods'" class="animate-in fade-in zoom-in-95 duration-300">
      <InternshipPeriodsTab />
    </div>
  </div>
</template>
