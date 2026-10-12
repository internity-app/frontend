<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import GeofenceForm from './_components/GeofenceForm.vue';
import type { GeofenceFormPayload } from '@/types/Company/Geofences/geofence';
import { useCreateGeofenceMutation } from '@/hooks/Company/Geofences/geofence.mutations';
import { MapPinned } from 'lucide-vue-next';

const router = useRouter();
const { mutate: createGeofence, isPending } = useCreateGeofenceMutation();

const handleSubmit = (payload: GeofenceFormPayload) => {
  createGeofence(payload, {
    onSuccess: () => {
      router.push({ name: 'company.geofences' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Geofence"
      subtitle="Tentukan titik lokasi dan radius area absensi untuk sebuah cabang."
      backUrl="/dashboard/company/geofences"
      :icon="MapPinned"
    />

    <GeofenceForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
