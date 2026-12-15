<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { School, MapPin, UserCog, Edit, Trash2, Globe } from '@lucide/vue';
import { formatDate } from '@/lib/date';
import { confirmThen } from '@/lib/confirm';
import { useAuthStore } from '@/lib/stores/auth';
import { Button } from '@/components/ui/button';
import {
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
import { usePlatformSchoolDetailQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useDeletePlatformSchoolMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const schoolId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('platform-schools:update'));
const canDelete = computed(() => authStore.hasPermission('platform-schools:delete'));

const { data, isLoading } = usePlatformSchoolDetailQuery(schoolId);
const { mutate: deleteSchool, isPending: isDeleting } = useDeletePlatformSchoolMutation();
const school = computed(() => data.value?.data);

const handleDelete = () => {
  const current = school.value;
  if (!current) return;
  confirmThen({
    title: t('platform.tenantProvisioning.schoolsIndex.deleteConfirm.title'),
    message: t('platform.tenantProvisioning.schoolsIndex.deleteConfirm.message', { name: current.name }),
  }, () => {
    deleteSchool(current.id, {
      onSuccess: () => {
        router.push({ name: 'platform.schools' });
      },
    });
  });
};
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('platform.tenantProvisioning.schoolDetail.title')"
      :subtitle="t('platform.tenantProvisioning.schoolDetail.subtitle')"
      back-url="/dashboard/platform/schools"
      :icon="School"
    >
      <template v-if="school" #actions>
        <Button v-if="canUpdate" variant="outline" @click="router.push({ name: 'platform.schools.edit', params: { id: school.id } })">
          <Edit class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.schoolsIndex.actionEdit') }}
        </Button>
        <Button v-if="canDelete" variant="destructive" :disabled="isDeleting" @click="handleDelete">
          <Trash2 class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.schoolsIndex.actionDelete') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="school">
      <DetailHero :title="school.name" :subtitle="school.npsn" :icon="School">
        <template #meta>
          <DetailMetaItem :icon="Globe" :label="school.timezone || '-'" />
          <DetailMetaItem
            :icon="School"
            :label="t('platform.tenantProvisioning.schoolDetail.createdSince', { date: formatDate(school.created_at) })"
          />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('platform.tenantProvisioning.schoolDetail.sections.profile')"
          :description="t('platform.tenantProvisioning.schoolDetail.sections.profileDescription')"
          :icon="MapPin"
        >
          <DetailFieldGrid :columns="2">
            <DetailField :label="t('platform.tenantProvisioning.school.nameLabel')" :value="school.name" />
            <DetailField :label="t('platform.tenantProvisioning.school.npsnLabel')" :value="school.npsn" />
            <DetailField :label="t('platform.tenantProvisioning.common.timezoneLabel')" :value="school.timezone || '-'" />
            <DetailField
              :label="t('platform.tenantProvisioning.common.radiusLabel')"
              :value="school.geofence_radius !== null ? `${school.geofence_radius} m` : '-'"
            />
            <DetailField
              :label="t('platform.tenantProvisioning.common.latitudeLabel')"
              :value="school.latitude !== null ? String(school.latitude) : '-'"
            />
            <DetailField
              :label="t('platform.tenantProvisioning.common.longitudeLabel')"
              :value="school.longitude !== null ? String(school.longitude) : '-'"
            />
            <DetailField
              :label="t('platform.tenantProvisioning.common.addressLabel')"
              :value="school.address || '-'"
              class="md:col-span-2"
            />
          </DetailFieldGrid>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('platform.tenantProvisioning.schoolDetail.sections.admin')"
            :description="t('platform.tenantProvisioning.schoolDetail.sections.adminDescription')"
            :icon="UserCog"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('platform.tenantProvisioning.common.fullNameLabel')" :value="school.admin_user?.full_name || '-'" />
              <DetailField :label="t('platform.tenantProvisioning.common.usernameLabel')" :value="school.admin_user?.username || '-'" />
              <DetailField :label="t('platform.tenantProvisioning.common.emailLabel')" :value="school.admin_user?.email || '-'" />
              <DetailField :label="t('platform.tenantProvisioning.schoolsIndex.columns.users')" :value="String(school.users_count ?? 0)" />
              <DetailField :label="t('platform.tenantProvisioning.schoolDetail.companiesCount')" :value="String(school.companies_count ?? 0)" />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :title="t('platform.tenantProvisioning.schoolDetail.notFoundTitle')"
      :description="t('platform.tenantProvisioning.schoolDetail.notFoundDescription')"
    />
  </DetailPage>
</template>
