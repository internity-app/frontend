<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';

const props = defineProps<{
  placeholder: string;
  majorId?: number | null;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const authStore = useAuthStore();
const enabled = computed(() => authStore.hasPermission('classes:read'));
const opened = ref(false);
const shouldFetch = computed(() => enabled.value && (opened.value || model.value !== undefined));

const search = ref('');
const filters = computed(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (props.majorId) f.major_id = props.majorId;
  if (search.value) f.search = search.value;
  return f;
});
const { data, isFetching } = useSchoolClassesQuery(filters, shouldFetch);

const options = computed(() => (data.value?.data?.data ?? []).map((schoolClass) => ({ value: schoolClass.id, label: schoolClass.name })));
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
