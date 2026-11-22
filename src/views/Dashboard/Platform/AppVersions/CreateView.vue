<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AppVersionForm from './_components/AppVersionForm.vue';
import { useCreateAppVersionMutation } from '@/hooks/Platform/AppVersions/appVersion.mutations';
import { Rocket } from '@lucide/vue';
import type { AppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const router = useRouter();
const { t } = useI18n();
const { mutate: createVersion, isPending } = useCreateAppVersionMutation();

const handleCreate = (payload: AppVersionPayload) => {
  createVersion(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.app-versions' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.appVersions.create.title')"
      :subtitle="t('platform.appVersions.create.subtitle')"
      backUrl="/dashboard/platform/app-versions"
      :icon="Rocket"
    />

    <AppVersionForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
