<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import type { StudentFilters } from '@/types/School/Students/student';

defineProps<{
  placeholder: string;
}>();

const model = defineModel<number | undefined>({ default: undefined });

const enabled = useAuthStore().hasPermission('students:read');

const search = ref('');
const filters = computed<StudentFilters>(() => ({ per_page: 20, search: search.value || undefined }));
const { data, isFetching } = enabled ? useStudentsQuery(filters) : { data: ref(undefined), isFetching: ref(false) };

const options = computed(() => (data.value?.data?.data ?? []).map((student) => ({
  value: student.id,
  label: student.full_name || student.student_number,
})));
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
    @update:model-value="(val) => { model = val === null ? undefined : Number(val); }"
  />
</template>
