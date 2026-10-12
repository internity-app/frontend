<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AppVersionForm from './_components/AppVersionForm.vue';
import { useCreateAppVersionMutation } from '@/hooks/Platform/AppVersions/appVersion.mutations';
import { Rocket } from 'lucide-vue-next';
import type { AppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const router = useRouter();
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
      title="Tambah Rilis Aplikasi"
      subtitle="Daftarkan versi baru beserta catatan rilis dan aturan pembaruannya."
      backUrl="/dashboard/platform/app-versions"
      :icon="Rocket"
    />

    <AppVersionForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
