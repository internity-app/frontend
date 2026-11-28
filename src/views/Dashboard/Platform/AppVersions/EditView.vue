<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AppVersionForm from './_components/AppVersionForm.vue';
import { useAppVersionDetailQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import { useUpdateAppVersionMutation } from '@/hooks/Platform/AppVersions/appVersion.mutations';
import { Rocket, Loader2 } from '@lucide/vue';
import type { UpdateAppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const versionId = computed(() => Number(route.params.id));

const { data: versionData, isLoading } = useAppVersionDetailQuery(versionId);
const version = computed(() => versionData.value?.data ?? null);

const { mutate: updateVersion, isPending } = useUpdateAppVersionMutation();

const handleUpdate = (payload: UpdateAppVersionPayload) => {
  updateVersion({ id: versionId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.app-versions' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.appVersions.edit.title')"
      :subtitle="t('platform.appVersions.edit.subtitle')"
      backUrl="/dashboard/platform/app-versions"
      :icon="Rocket"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="!version" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      {{ t('platform.appVersions.edit.notFound') }}
    </div>

    <AppVersionForm
      v-else
      :key="version.id"
      :version="version"
      :is-pending="isPending"
      @update="handleUpdate"
    />
  </div>
</template>
