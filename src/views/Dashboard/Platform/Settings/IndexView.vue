<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { SlidersHorizontal } from '@lucide/vue';
import PageHeader from '@/components/shared/PageHeader.vue';
import SettingsPanel from '@/components/shared/SettingsPanel.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { usePlatformSettingsQuery } from '@/hooks/Platform/Settings/platformSetting.queries';
import { useUpdatePlatformSettingMutation } from '@/hooks/Platform/Settings/platformSetting.mutations';
import type { SettingKey, UpdateSettingPayload } from '@/types/Common/setting';

const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('platform-settings:update'));

const { data, isLoading } = usePlatformSettingsQuery();
const { mutate: updateSetting } = useUpdatePlatformSettingMutation();
const savingKeys = ref<SettingKey[]>([]);

const handleSave = ({ key, data: payload }: { key: SettingKey; data: UpdateSettingPayload }) => {
  if (!savingKeys.value.includes(key)) savingKeys.value = [...savingKeys.value, key];
  updateSetting(
    { key, payload },
    { onSettled: () => { savingKeys.value = savingKeys.value.filter((item) => item !== key); } },
  );
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('platform.settings.title')"
      :subtitle="t('platform.settings.subtitle')"
      :icon="SlidersHorizontal"
    />

    <SettingsPanel
      scope="all"
      :settings="data?.data ?? []"
      :is-loading="isLoading"
      :can-update="canUpdate"
      :saving-keys="savingKeys"
      @save="handleSave"
    />
  </div>
</template>
