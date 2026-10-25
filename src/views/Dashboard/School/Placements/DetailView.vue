<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Download, Edit, MapPin } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePlacementDetailQuery } from '@/hooks/School/Placements/placement.queries';
import { useExportPlacementDocumentationsMutation } from '@/hooks/School/Placements/placement.mutations';
import { formatDate } from '@/lib/date';
import { getDurationDays, getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/placement';
import { useAuthStore } from '@/stores/auth';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const placementId = computed(() => Number(route.params.id));

const canUpdate = computed(() => authStore.hasPermission('placements:update'));
const canExport = computed(() => authStore.hasPermission('placements:export'));

const { data, isLoading } = usePlacementDetailQuery(placementId);
const { mutate: exportDocumentations, isPending: isExportingDocs } = useExportPlacementDocumentationsMutation();

const placement = computed(() => data.value?.data);
const location = computed(() => (placement.value ? getPlacementLocation(placement.value) : null));

const fields = computed(() => {
  const p = placement.value;
  if (!p) return [];

  const days = getDurationDays(p.start_date, p.end_date);
  const supervisor = p.school_supervisor;
  const classMajor = [p.student?.class?.name, p.student?.class?.major?.name].filter(Boolean).join(' / ');

  return [
    { label: t('schoolPlacement.placements.detail.studentNumber'), value: p.student?.student_number || '-' },
    { label: t('schoolPlacement.placements.detail.classMajor'), value: classMajor || '-' },
    { label: t('schoolPlacement.placements.detail.placementType'), value: t(`schoolPlacement.placements.type.${p.placement_type}.label`) },
    { label: t('schoolPlacement.placements.detail.period'), value: p.internship_period?.name || '-' },
    {
      label: t('schoolPlacement.placements.detail.duration'),
      value: `${formatDate(p.start_date)} - ${formatDate(p.end_date)}${days ? ` (${t('schoolPlacement.placements.days', { count: days })})` : ''}`
    },
    // Hanya terisi saat penempatan difinalisasi, jadi tidak ditampilkan selama masih kosong.
    ...(p.actual_end_date ? [{ label: t('schoolPlacement.placements.detail.actualEndDate'), value: formatDate(p.actual_end_date) }] : []),
    {
      label: t('schoolPlacement.placements.detail.schoolSupervisor'),
      value: supervisor ? [supervisor.full_name, supervisor.employee_number].filter(Boolean).join(' - ') || '-' : '-'
    },
    ...(p.placement_type === 'Industry'
      ? [{ label: t('schoolPlacement.placements.detail.companySupervisor'), value: p.company_supervisor?.full_name || '-' }]
      : []),
    { label: t('schoolPlacement.placements.detail.assessmentTemplate'), value: p.school_assessment_template?.name || '-' }
  ];
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      :title="t('schoolPlacement.placements.detail.title')"
      :subtitle="t('schoolPlacement.placements.detail.subtitle')"
      back-url="/dashboard/school/placements"
      :icon="MapPin"
    >
      <template v-if="placement" #action>
        <div class="flex gap-2">
          <Button v-if="canExport" variant="outline" :disabled="isExportingDocs" @click="exportDocumentations({ internship_placement_id: placement.id })">
            <Download class="w-4 h-4" /> {{ t('schoolPlacement.placements.index.downloadDocs') }}
          </Button>
          <Button v-if="canUpdate" variant="navy" @click="router.push({ name: 'school.placements.edit', params: { id: placement.id } })">
            <Edit class="w-4 h-4" /> {{ t('schoolPlacement.placements.index.edit') }}
          </Button>
        </div>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex items-center justify-center min-h-72">
      <div class="text-slate-500 font-medium">{{ t('schoolPlacement.placements.detail.loading') }}</div>
    </div>

    <div v-else-if="placement && location" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div class="flex flex-col gap-1">
          <h3 class="text-xl font-bold text-slate-800">{{ placement.student?.full_name || '-' }}</h3>
          <p class="text-sm font-semibold text-navy-internity">{{ location.title }}</p>
          <p class="text-sm text-slate-500">{{ location.subtitle }}</p>
        </div>
        <Badge
          :variant="getPlacementStatusVariant(placement.status)"
          :class="placement.status === 'Dropped' ? 'border-red-300 text-red-600' : undefined"
        >
          {{ getPlacementStatusLabel(placement.status) }}
        </Badge>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t">
        <div v-for="field in fields" :key="field.label">
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ field.label }}</p>
          <p class="text-sm text-slate-800 mt-1">{{ field.value }}</p>
        </div>
      </div>

      <div v-if="placement.notes" class="pt-4 border-t">
        <p class="text-xs font-semibold text-slate-500 uppercase mb-2">{{ t('schoolPlacement.placements.detail.notes') }}</p>
        <p class="text-sm text-slate-800 bg-slate-50 p-3 rounded border border-slate-100">{{ placement.notes }}</p>
      </div>
    </div>

    <div v-else class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <MapPin class="w-10 h-10 text-slate-300" />
      <p class="text-sm font-semibold text-slate-700">{{ t('schoolPlacement.placements.detail.notFoundTitle') }}</p>
      <p class="text-xs text-slate-500">{{ t('schoolPlacement.placements.detail.notFoundDescription') }}</p>
    </div>
  </div>
</template>
