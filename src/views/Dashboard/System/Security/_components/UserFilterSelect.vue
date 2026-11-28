<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useUsersQuery } from '@/hooks/System/Users/user.queries';
import type { UserFilters } from '@/types/System/Users/user';

const userId = defineModel<number | null>({ required: true });

const { t } = useI18n();

const userSearch = ref('');
const userFilters = computed<UserFilters>(() => ({ per_page: 20, search: userSearch.value || undefined }));
const { data, isFetching } = useUsersQuery(userFilters);
const userOptions = computed(() => (data.value?.data?.data ?? []).map((user) => ({ value: user.id, label: user.full_name })));
</script>

<template>
  <AsyncSelect
    v-model:search="userSearch"
    :model-value="userId"
    :options="userOptions"
    :loading="isFetching"
    :placeholder="t('system.security.allUsers')"
    clearable
    @update:model-value="(value) => { userId = value === null ? null : Number(value); }"
  />
</template>
