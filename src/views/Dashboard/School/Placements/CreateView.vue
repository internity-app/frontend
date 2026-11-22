<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import PlacementForm from './_components/PlacementForm.vue';
import { useCreatePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { MapPin } from '@lucide/vue';
import type { PlacementPayload } from '@/types/School/Placements/placement';

const router = useRouter();
const { t } = useI18n();
const { mutate: createPlacement, isPending } = useCreatePlacementMutation();

const handleSubmit = (payload: PlacementPayload) => {
  createPlacement(payload, {
    onSuccess: () => {
      router.push({ name: 'school.placements' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.placements.create.title')"
      :subtitle="t('schoolPlacement.placements.create.subtitle')"
      backUrl="/dashboard/school/placements"
      :icon="MapPin"
    />

    <PlacementForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
