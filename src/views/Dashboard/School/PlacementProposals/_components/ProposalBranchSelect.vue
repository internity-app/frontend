<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';

const props = defineProps<{
  companyId: number | null;
}>();

const branchId = defineModel<number | null>({ required: true });

const { t } = useI18n();
const NONE = 'none';

const hasCompany = computed(() => !!props.companyId);
const branchFilters = computed(() => ({ company_id: props.companyId ?? undefined, per_page: 100 }));
const { data } = useBranchesQuery(branchFilters, hasCompany);
const branchOptions = computed(() => (hasCompany.value ? data.value?.data?.data ?? [] : []));
</script>

<template>
  <Select
    :model-value="branchId ? String(branchId) : NONE"
    :disabled="branchOptions.length === 0"
    @update:model-value="(val) => { branchId = val === NONE ? null : Number(val); }"
  >
    <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
    <SelectContent>
      <SelectItem :value="NONE">{{ t('schoolPlacement.proposals.form.branchNone') }}</SelectItem>
      <SelectItem v-for="opt in branchOptions" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
    </SelectContent>
  </Select>
</template>
