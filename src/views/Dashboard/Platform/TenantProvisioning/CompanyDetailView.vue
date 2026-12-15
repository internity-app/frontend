<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Building2, MapPin, UserCog, Edit, Trash2, Globe } from '@lucide/vue';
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
import { usePlatformCompanyDetailQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useDeletePlatformCompanyMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const companyId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('platform-companies:update'));
const canDelete = computed(() => authStore.hasPermission('platform-companies:delete'));

const { data, isLoading } = usePlatformCompanyDetailQuery(companyId);
const { mutate: deleteCompany, isPending: isDeleting } = useDeletePlatformCompanyMutation();
const company = computed(() => data.value?.data);

const handleDelete = () => {
  const current = company.value;
  if (!current) return;
  confirmThen({
    title: t('platform.tenantProvisioning.companiesIndex.deleteConfirm.title'),
    message: t('platform.tenantProvisioning.companiesIndex.deleteConfirm.message', { name: current.name }),
  }, () => {
    deleteCompany(current.id, {
      onSuccess: () => {
        router.push({ name: 'platform.companies' });
      },
    });
  });
};
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('platform.tenantProvisioning.companyDetail.title')"
      :subtitle="t('platform.tenantProvisioning.companyDetail.subtitle')"
      back-url="/dashboard/platform/companies"
      :icon="Building2"
    >
      <template v-if="company" #actions>
        <Button v-if="canUpdate" variant="outline" @click="router.push({ name: 'platform.companies.edit', params: { id: company.id } })">
          <Edit class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.companiesIndex.actionEdit') }}
        </Button>
        <Button v-if="canDelete" variant="destructive" :disabled="isDeleting" @click="handleDelete">
          <Trash2 class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.companiesIndex.actionDelete') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="company">
      <DetailHero :title="company.name" :subtitle="company.email || '-'" :icon="Building2">
        <template #meta>
          <DetailMetaItem v-if="company.website" :icon="Globe" :label="company.website" />
          <DetailMetaItem
            :icon="Building2"
            :label="t('platform.tenantProvisioning.companyDetail.createdSince', { date: formatDate(company.created_at) })"
          />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('platform.tenantProvisioning.companyDetail.sections.profile')"
          :description="t('platform.tenantProvisioning.companyDetail.sections.profileDescription')"
          :icon="Building2"
        >
          <DetailFieldGrid :columns="2">
            <DetailField :label="t('platform.tenantProvisioning.company.nameLabel')" :value="company.name" />
            <DetailField :label="t('platform.tenantProvisioning.company.emailLabel')" :value="company.email || '-'" />
            <DetailField :label="t('platform.tenantProvisioning.company.websiteLabel')" :value="company.website || '-'" />
            <DetailField :label="t('platform.tenantProvisioning.companiesIndex.columns.partnerships')" :value="String(company.partnerships_count ?? 0)" />
            <DetailField
              :label="t('platform.tenantProvisioning.company.descriptionLabel')"
              :value="company.description || '-'"
              class="md:col-span-2"
            />
          </DetailFieldGrid>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('platform.tenantProvisioning.companyDetail.sections.admin')"
            :description="t('platform.tenantProvisioning.companyDetail.sections.adminDescription')"
            :icon="UserCog"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('platform.tenantProvisioning.companiesIndex.columns.admin')" :value="company.admin_supervisor?.full_name || '-'" />
              <DetailField :label="t('platform.tenantProvisioning.companiesIndex.columns.branches')" :value="String(company.branches_count ?? 0)" />
            </DetailFieldGrid>
          </DetailSection>

          <DetailSection
            v-if="company.branches?.length"
            :title="t('platform.tenantProvisioning.companyDetail.sections.branches')"
            :description="t('platform.tenantProvisioning.companyDetail.sections.branchesDescription')"
            :icon="MapPin"
          >
            <DetailFieldGrid :columns="1">
              <DetailField v-for="branch in company.branches" :key="branch.id" :label="branch.name" :value="branch.address || '-'" />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :title="t('platform.tenantProvisioning.companyDetail.notFoundTitle')"
      :description="t('platform.tenantProvisioning.companyDetail.notFoundDescription')"
    />
  </DetailPage>
</template>
