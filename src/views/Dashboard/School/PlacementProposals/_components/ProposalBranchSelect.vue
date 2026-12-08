<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';

const props = defineProps<{
  companyId: number | null;
}>();

const branchId = defineModel<number | null>({ required: true });

const { t } = useI18n();
const branchSearch = ref('');
const dropdownOpened = shallowRef(false);

watch(() => props.companyId, () => {
  branchSearch.value = '';
  dropdownOpened.value = false;
});

const shouldFetch = computed(() => !!props.companyId && (dropdownOpened.value || branchId.value !== null));
const branchFilters = computed(() => ({
  company_id: props.companyId ?? undefined,
  per_page: 20,
  search: branchSearch.value || undefined,
}));
const { data, isFetching } = useBranchesQuery(branchFilters, shouldFetch);
const branchOptions = computed(() => (props.companyId
  ? (data.value?.data?.data ?? []).map((opt) => ({ value: opt.id, label: opt.name }))
  : []));
</script>

<template>
  <AsyncSelect
    v-model:search="branchSearch"
    :model-value="branchId"
    :options="branchOptions"
    :loading="isFetching"
    :disabled="!companyId"
    :placeholder="t('schoolPlacement.proposals.form.branchNone')"
    clearable
    @open="dropdownOpened = true"
    @update:model-value="(val) => { branchId = val === null ? null : Number(val); }"
  />
</template>
