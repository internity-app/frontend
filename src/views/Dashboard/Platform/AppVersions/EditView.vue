<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AppVersionForm from './_components/AppVersionForm.vue';
import { useAppVersionDetailQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import { useUpdateAppVersionMutation } from '@/hooks/Platform/AppVersions/appVersion.mutations';
import { Rocket, Loader2 } from 'lucide-vue-next';
import type { UpdateAppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const route = useRoute();
const router = useRouter();
const versionId = computed(() => Number(route.params.id));

// Form diisi dari GET /platform/app-versions/{id}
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
      title="Edit Rilis Aplikasi"
      subtitle="Perbarui catatan rilis, URL unduhan, dan aturan pembaruan."
      backUrl="/dashboard/platform/app-versions"
      :icon="Rocket"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="!version" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      Rilis tidak ditemukan.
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
