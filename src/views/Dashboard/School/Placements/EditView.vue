<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import PlacementForm from './_components/PlacementForm.vue';
import { useUpdatePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { usePlacementDetailQuery } from '@/hooks/School/Placements/placement.queries';
import { MapPin, Loader2 } from '@lucide/vue';
import type { PlacementUpdatePayload } from '@/types/School/Placements/placement';

const router = useRouter();
const { t } = useI18n();
const route = useRoute();
const placementId = computed(() => Number(route.params.id));

const { data: detailData, isLoading: isLoadingDetail } = usePlacementDetailQuery(placementId);
const { mutate: updatePlacement, isPending } = useUpdatePlacementMutation();

const handleUpdate = (payload: PlacementUpdatePayload) => {
  updatePlacement({ id: placementId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.placements' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.placements.edit.title')"
      :subtitle="t('schoolPlacement.placements.edit.subtitle')"
      backUrl="/dashboard/school/placements"
      :icon="MapPin"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <PlacementForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :placement="detailData.data"
      :is-pending="isPending"
      @update="handleUpdate"
    />

    <DetailEmptyState
      v-else
      :icon="MapPin"
      :title="t('schoolPlacement.placements.detail.notFoundTitle')"
      :description="t('schoolPlacement.placements.detail.notFoundDescription')"
    />
  </div>
</template>
