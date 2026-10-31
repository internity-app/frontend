<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';

/**
 * Filter perusahaan atau pembimbing sekolah dengan pencarian ke server, untuk daftar yang bisa mencapai ratusan data.
 * Nilai kosong (`undefined`) berarti "semua".
 */
const props = defineProps<{
  kind: 'company' | 'supervisor';
  placeholder: string;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('placements:read'));

const search = ref('');
const params = computed(() => (
  props.kind === 'company' ? { company_search: search.value || undefined } : { supervisor_search: search.value || undefined }
));
const { data, isFetching } = usePlacementFilterOptionsQuery(enabled, params);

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
    @update:model-value="(val) => { model = val === null ? undefined : Number(val); }"
  />
</template>
