<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import type { CompanyFilters } from '@/types/School/Companies/company';

const props = defineProps<{
  placeholder: string;
  activeOnly?: boolean;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('companies:read'));
const opened = ref(false);
const shouldFetch = computed(() => enabled.value && (opened.value || model.value !== undefined));

const search = ref('');
const filters = computed<CompanyFilters>(() => ({
  per_page: 20,
  search: search.value || undefined,
  partnership_status: props.activeOnly ? 'Active' : undefined,
}));
const { data, isFetching } = useCompanyOptionsQuery(filters, shouldFetch);

const options = computed(() => (data.value?.data?.data ?? []).map((company) => ({ value: company.id, label: company.name })));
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
