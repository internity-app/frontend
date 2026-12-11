<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import type { MajorFilters } from '@/types/School/Majors/major';

defineProps<{
  placeholder: string;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('classes:read'));
const opened = ref(false);
const shouldFetch = computed(() => enabled.value && (opened.value || model.value !== undefined));

const search = ref('');
const filters = computed<MajorFilters>(() => ({ per_page: 20, search: search.value || undefined }));
const { data, isFetching } = useSchoolMajorsListQuery(shouldFetch, filters);

const options = computed(() => (data.value?.data?.data ?? []).map((major) => ({ value: major.id, label: major.name })));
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
