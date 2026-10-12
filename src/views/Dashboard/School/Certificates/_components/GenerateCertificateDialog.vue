<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { useDebounce } from '@vueuse/core';
import * as z from 'zod';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useGenerateCertificateMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { Loader2, FilePlus2 } from 'lucide-vue-next';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

// Backend menolak penempatan berstatus Cancelled/Dropped, sertifikat yang sudah ada, dan penilaian yang belum lengkap.
const ELIGIBLE_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Completed', label: 'Selesai' },
  { value: 'Active', label: 'Aktif' }
];

const schema = toTypedSchema(z.object({
  internship_placement_id: z
    .number({ required_error: 'Penempatan PKL wajib dipilih', invalid_type_error: 'Penempatan PKL wajib dipilih' })
    .int()
    .min(1, 'Penempatan PKL wajib dipilih')
}));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema
});

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const placementStatus = ref('Completed');

const placementFilters = computed<PlacementFilters>(() => {
  const f: PlacementFilters = { page: 1, per_page: 100, status: placementStatus.value };
  if (debouncedSearch.value) f.search = debouncedSearch.value;
  return f;
});

// Hanya fetch saat dialog terbuka (komponen tetap ter-mount di IndexView)
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters, computed(() => props.open));
const { mutate: generateCertificate, isPending } = useGenerateCertificateMutation();

const placements = computed(() => placementsData.value?.data?.data ?? []);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    resetForm();
    search.value = '';
    placementStatus.value = 'Completed';
  }
});

watch([debouncedSearch, placementStatus], () => {
  resetForm();
});

const onSubmit = handleSubmit((values) => {
  generateCertificate(values, {
    onSuccess: () => emit('update:open', false)
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Buat Sertifikat Sekolah</DialogTitle>
        <DialogDescription>
          Pilih penempatan PKL siswa. Sertifikat berstatus draf akan dibuat otomatis jika penilaian siswa sudah lengkap dan belum pernah dibuatkan sertifikat.
        </DialogDescription>
      </DialogHeader>

      <form id="generate-certificate-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="sm:col-span-2">
            <Input v-model="search" placeholder="Cari nama siswa atau NIS..." class="w-full" />
          </div>
          <Select v-model="placementStatus">
            <SelectTrigger class="w-full"><SelectValue placeholder="Status Penempatan" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="st in ELIGIBLE_STATUS_OPTIONS" :key="st.value" :value="st.value">
                {{ st.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>Siswa / Penempatan PKL</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="isLoadingPlacements ? 'Memuat penempatan...' : 'Pilih Siswa (Penempatan)'" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="pl in placements" :key="pl.id" :value="String(pl.id)">
                  {{ pl.student?.full_name || '-' }} ({{ pl.student?.student_number || '-' }}) - {{ pl.company?.name || 'Tanpa perusahaan' }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Batal</Button>
        <Button type="submit" form="generate-certificate-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <FilePlus2 v-else class="w-4 h-4" />
          Buat Sertifikat
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
