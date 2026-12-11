<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import type { BranchFilters } from '@/types/Company/Branches/branch';

const props = defineProps<{
  placeholder: string;
  companyId?: number | null;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const { t } = useI18n();
const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('company-branches:read'));
const opened = ref(false);
const shouldFetch = computed(() => enabled.value && (opened.value || model.value !== undefined));

const search = ref('');
const filters = computed<BranchFilters>(() => ({
  per_page: 20,
  search: search.value || undefined,
  company_id: props.companyId ?? undefined,
}));
const { data, isFetching } = useBranchesQuery(filters, shouldFetch);

const options = computed(() => (data.value?.data?.data ?? []).map((branch) => {
  const companyName = authStore.isCompanyUser ? null : branch.company?.name ?? null;
  return {
    value: branch.id,
    label: companyName ? t('companyOps.shared.branchWithCompany', { branch: branch.name, company: companyName }) : branch.name,
  };
}));
</script>

<template>
  <AsyncSelect
    v-if="enabled"
    v-model:search="search"
    :model-value="model ?? null"
    :options="options"
    :loading="isFetching"
    :placeholder="placeholder"
    clearable
    @open="opened = true"
    @update:model-value="(val) => { model = val === null ? undefined : Number(val); }"
  />
</template>
