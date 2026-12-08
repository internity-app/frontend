<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';

const props = defineProps<{
  kind: 'company' | 'supervisor';
  placeholder: string;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('placements:read'));
const opened = ref(false);
const shouldFetch = computed(() => enabled.value && (opened.value || model.value !== undefined));

const search = ref('');
const params = computed(() => (
  props.kind === 'company' ? { company_search: search.value || undefined } : { supervisor_search: search.value || undefined }
));
const { data, isFetching } = usePlacementFilterOptionsQuery(shouldFetch, params);

const options = computed(() => {
  if (props.kind === 'company') {
    return (data.value?.data?.companies ?? []).map((o) => ({ value: o.id, label: o.name }));
  }
  return (data.value?.data?.supervisors ?? []).map((o) => ({ value: o.id, label: [o.employee_number, o.name].filter(Boolean).join(' - ') }));
});
</script>

<template>
  <AsyncSelect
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
