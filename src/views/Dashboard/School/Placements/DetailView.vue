<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { BookOpen, CalendarRange, Edit, GraduationCap, IdCard, MapPin, Phone, UserCheck, Users } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { usePlacementDetailQuery } from '@/hooks/School/Placements/placement.queries';
import { formatDate } from '@/lib/date';
import { getDurationDays, getInitials, getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const placementId = computed(() => Number(route.params.id));

const canUpdate = computed(() => authStore.hasPermission('placements:update'));

const { data, isLoading } = usePlacementDetailQuery(placementId);

const placement = computed(() => data.value?.data);
const location = computed(() => (placement.value ? getPlacementLocation(placement.value) : null));

const durationText = computed(() => {
  const p = placement.value;
  if (!p) return '-';
  const days = getDurationDays(p.start_date, p.end_date);
  return `${formatDate(p.start_date)} - ${formatDate(p.end_date)}${days ? ` (${t('schoolPlacement.placements.days', { count: days })})` : ''}`;
});

const schoolSupervisorText = computed(() => {
  const supervisor = placement.value?.school_supervisor;
  return supervisor ? [supervisor.full_name, supervisor.employee_number].filter(Boolean).join(' - ') : null;
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPlacement.placements.detail.title')"
      :subtitle="t('schoolPlacement.placements.detail.subtitle')"
      back-url="/dashboard/school/placements"
      :icon="MapPin"
    >
      <template v-if="placement && canUpdate" #actions>
        <Button variant="navy" @click="router.push({ name: 'school.placements.edit', params: { id: placement.id } })">
          <Edit class="w-4 h-4" /> {{ t('schoolPlacement.placements.index.edit') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="placement && location">
      <DetailHero
        :title="placement.student?.full_name || '-'"
        :initials="getInitials(placement.student?.full_name)"
      >
        <template #badges>
          <Badge :variant="getPlacementStatusVariant(placement.status)">{{ getPlacementStatusLabel(placement.status) }}</Badge>
          <Badge variant="neutralSoft">{{ t(`schoolPlacement.placements.type.${placement.placement_type}.label`) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('ui.studentIdentity.nis')" :value="placement.student?.student_number" :icon="IdCard" />
          <DetailMetaItem :label="t('ui.studentIdentity.class')" :value="placement.student?.class?.name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('ui.studentIdentity.major')" :value="placement.student?.class?.major?.name" :icon="BookOpen" />
          <DetailMetaItem :label="t('schoolPlacement.placements.detail.location')" :value="location.title" :icon="MapPin" />
          <DetailMetaItem :label="t('schoolPlacement.placements.detail.period')" :value="placement.internship_period?.name" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolPlacement.placements.detail.duration')" :value="durationText" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolPlacement.placements.detail.schoolSupervisor')" :value="schoolSupervisorText" :icon="UserCheck" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('schoolPlacement.placements.detail.sections.placement')"
          :description="t('schoolPlacement.placements.detail.sections.placementDescription')"
          :icon="MapPin"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolPlacement.placements.detail.location')" :value="[location.title, location.subtitle].filter(Boolean).join(' - ')" full />
            <DetailField :label="t('schoolPlacement.placements.detail.placementType')" :value="t(`schoolPlacement.placements.type.${placement.placement_type}.label`)" />
            <DetailField :label="t('schoolPlacement.placements.detail.period')" :value="placement.internship_period?.name" />
            <DetailField :label="t('schoolPlacement.placements.detail.duration')" :value="durationText" />
            <DetailField v-if="placement.actual_end_date" :label="t('schoolPlacement.placements.detail.actualEndDate')" :value="formatDate(placement.actual_end_date)" />
            <DetailField :label="t('ui.studentIdentity.class')" :value="placement.student?.class?.name" />
            <DetailField :label="t('ui.studentIdentity.major')" :value="placement.student?.class?.major?.name" />
          </DetailFieldGrid>

          <DetailCallout v-if="placement.notes" class="mt-6" :title="t('schoolPlacement.placements.detail.notes')">
            {{ placement.notes }}
          </DetailCallout>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('schoolPlacement.placements.detail.sections.supervisors')"
            :description="t('schoolPlacement.placements.detail.sections.supervisorsDescription')"
            :icon="Users"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('schoolPlacement.placements.detail.schoolSupervisor')" :value="schoolSupervisorText" :icon="UserCheck" />
              <template v-if="placement.placement_type === 'Industry'">
                <DetailField :label="t('schoolPlacement.placements.detail.companySupervisor')" :value="placement.company_supervisor?.full_name" :icon="UserCheck" />
                <DetailField :label="t('schoolPlacement.placements.detail.companySupervisorPhone')" :value="placement.company_supervisor?.phone_number" :icon="Phone" />
              </template>
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="MapPin"
      :title="t('schoolPlacement.placements.detail.notFoundTitle')"
      :description="t('schoolPlacement.placements.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
