<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import GeofenceForm from './_components/GeofenceForm.vue';
import type { GeofenceFormPayload } from '@/types/Company/Geofences/geofence';
import { useGeofenceDetailQuery } from '@/hooks/Company/Geofences/geofence.queries';
import { useUpdateGeofenceMutation } from '@/hooks/Company/Geofences/geofence.mutations';
import { MapPinned, Loader2 } from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const geofenceId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useGeofenceDetailQuery(geofenceId);
const { mutate: updateGeofence, isPending } = useUpdateGeofenceMutation();

const handleSubmit = (payload: GeofenceFormPayload) => {
  updateGeofence({ id: geofenceId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.geofences' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Geofence"
      subtitle="Perbarui lokasi dan radius area absensi."
      backUrl="/dashboard/company/geofences"
      :icon="MapPinned"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <GeofenceForm
      v-else
      :key="detailData.data.id"
      :geofence="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
