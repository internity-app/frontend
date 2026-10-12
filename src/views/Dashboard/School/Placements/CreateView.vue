<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import PlacementForm from './_components/PlacementForm.vue';
import { useCreatePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { MapPin } from 'lucide-vue-next';
import type { PlacementPayload } from '@/types/School/Placements/placement';

const router = useRouter();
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
      title="Tambah Penempatan PKL"
      subtitle="Tentukan siswa, mitra, dan detail penugasan magang."
      backUrl="/dashboard/school/placements"
      :icon="MapPin"
    />

    <PlacementForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
