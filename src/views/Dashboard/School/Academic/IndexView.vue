<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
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

/** Tab baru dipasang saat pertama dibuka, lalu tetap terpasang supaya state tabelnya tidak hilang. */
const visited = reactive<Record<AcademicTab, boolean>>({ academic_years: false, internship_periods: false });
watch(activeTab, (tab) => { visited[tab] = true; }, { immediate: true });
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

    <div v-if="visited.academic_years" v-show="activeTab === 'academic_years'" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <AcademicYearsTab />
    </div>
    <div v-if="visited.internship_periods" v-show="activeTab === 'internship_periods'" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <InternshipPeriodsTab />
    </div>
  </div>
</template>
