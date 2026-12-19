<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Building2, CalendarRange, GraduationCap, MapPin, Phone, School, UserCheck, Users } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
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
import { useStudentPlacementDetailQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { formatDate } from '@/lib/date';
import { getDurationDays, getInitials, getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const placementId = computed(() => Number(route.params.id));
const isGuardian = computed(() => authStore.hasRoleType('Guardian'));

const { data, isLoading } = useStudentPlacementDetailQuery(placementId);

const placement = computed(() => data.value?.data ?? null);
const location = computed(() => (placement.value ? getPlacementLocation(placement.value) : null));
const isSchoolPlacement = computed(() => placement.value?.placement_type === 'School');

const durationText = computed(() => {
  const p = placement.value;
  if (!p) return '-';
  const days = getDurationDays(p.start_date, p.end_date);
  return `${formatDate(p.start_date)} - ${formatDate(p.end_date)}${days ? ` (${t('schoolPlacement.placements.days', { count: days })})` : ''}`;
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('studentPlacement.detail.title')"
      :subtitle="t('studentPlacement.detail.subtitle')"
      back-url="/dashboard/student/placements"
      :icon="Building2"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="placement && location">
      <DetailHero
        :title="location.title"
        :initials="getInitials(location.title)"
      >
        <template #badges>
          <Badge :variant="getPlacementStatusVariant(placement.status)">
            {{ getPlacementStatusLabel(placement.status) }}
          </Badge>
          <Badge variant="tealSoft">
            {{ t(`schoolPlacement.placements.type.${placement.placement_type}.label`) }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem
            v-if="isGuardian && placement.student?.full_name"
            :label="t('studentPlacement.detail.student')"
            :value="placement.student.full_name"
            :icon="GraduationCap"
          />
          <DetailMetaItem
            v-if="location.subtitle"
            :label="t('studentPlacement.detail.branch')"
            :value="location.subtitle"
            :icon="MapPin"
          />
          <DetailMetaItem
            :label="t('studentPlacement.detail.period')"
            :value="placement.internship_period?.name"
            :icon="CalendarRange"
          />
          <DetailMetaItem
            :label="t('studentPlacement.detail.duration')"
            :value="durationText"
            :icon="CalendarRange"
          />
        </template>
      </DetailHero>

      <DetailLayout>
        <div class="space-y-6">
          <DetailSection
            :title="t('studentPlacement.detail.sections.period')"
            :description="t('studentPlacement.detail.sections.periodDescription')"
            :icon="CalendarRange"
          >
            <DetailFieldGrid>
              <DetailField
                v-if="placement.internship_period?.name"
                :label="t('studentPlacement.detail.period')"
                :value="placement.internship_period.name"
              />
              <DetailField
                :label="t('studentPlacement.detail.duration')"
                :value="durationText"
              />
              <DetailField
                v-if="placement.actual_end_date"
                :label="t('studentPlacement.detail.actualEndDate')"
                :value="formatDate(placement.actual_end_date)"
              />
            </DetailFieldGrid>
          </DetailSection>

          <DetailSection
            :title="t('studentPlacement.detail.sections.location')"
            :description="t('studentPlacement.detail.sections.locationDescription')"
            :icon="isSchoolPlacement ? School : Building2"
          >
            <DetailFieldGrid>
              <DetailField
                :label="isSchoolPlacement ? t('studentPlacement.detail.school') : t('studentPlacement.detail.company')"
                :value="location.title"
              />
              <DetailField
                v-if="location.subtitle"
                :label="t('studentPlacement.detail.branch')"
                :value="location.subtitle"
              />
            </DetailFieldGrid>

            <DetailCallout v-if="placement.notes?.trim()" class="mt-6" :title="t('studentPlacement.detail.notes')">
              {{ placement.notes.trim() }}
            </DetailCallout>
          </DetailSection>
        </div>

        <template #aside>
          <DetailSection
            :title="t('studentPlacement.detail.sections.mentors')"
            :description="t('studentPlacement.detail.sections.mentorsDescription')"
            :icon="Users"
          >
            <DetailFieldGrid :columns="1">
              <template v-if="!isSchoolPlacement">
                <DetailField
                  :label="t('studentPlacement.detail.companySupervisor')"
                  :value="placement.company_supervisor?.full_name"
                  :icon="UserCheck"
                />
                <DetailField
                  v-if="placement.company_supervisor?.phone_number"
                  :label="t('studentPlacement.detail.supervisorPhone')"
                  :value="placement.company_supervisor.phone_number"
                  :icon="Phone"
                />
              </template>
              <DetailField
                :label="t('studentPlacement.detail.schoolSupervisor')"
                :value="placement.school_supervisor?.full_name"
                :icon="UserCheck"
              />
              <DetailField
                v-if="placement.school_supervisor?.employee_number"
                :label="t('studentPlacement.detail.supervisorNip')"
                :value="placement.school_supervisor.employee_number"
                :icon="UserCheck"
              />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="Building2"
      :title="t('studentPlacement.detail.notFoundTitle')"
      :description="t('studentPlacement.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
