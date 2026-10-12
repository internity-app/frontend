<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useCreateFollowUpMutation } from '@/hooks/School/FollowUps/followUp.mutations';
import { useFollowUpFilterOptionsQuery } from '@/hooks/School/FollowUps/followUp.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { MessageSquareText, Loader2, Save, X } from 'lucide-vue-next';
import { ref } from 'vue';
import type { PlacementFilters } from '@/types/School/Placements/placement';
import { FOLLOW_UP_CATEGORIES, FOLLOW_UP_STATUSES, FOLLOW_UP_STATUS_LABELS, FOLLOW_UP_CATEGORY_LABELS, type FollowUpCategory, type FollowUpStatus } from '@/types/School/FollowUps/followUp';

const router = useRouter();

const schema = toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: 'Siswa/Penempatan wajib dipilih', invalid_type_error: 'Siswa/Penempatan wajib dipilih' }).int().min(1, 'Siswa/Penempatan wajib dipilih'),
  category: z.enum(FOLLOW_UP_CATEGORIES, { required_error: 'Kategori wajib dipilih', invalid_type_error: 'Kategori tidak valid' }),
  content: z.string({ required_error: 'Isi catatan wajib diisi' }).trim().min(1, 'Isi catatan wajib diisi'),
  status: z.enum(FOLLOW_UP_STATUSES, { invalid_type_error: 'Status tidak valid' }).optional()
}));

const { handleSubmit, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    content: '',
  }
});

const { mutate: createFollowUp, isPending } = useCreateFollowUpMutation();
const { data: formOptions, isLoading: isLoadingOptions } = useFollowUpFilterOptionsQuery();
// Hanya penempatan aktif yang relevan untuk catatan tindak lanjut; BE sudah membatasi ke bimbingan sendiri
const placementFilters = ref<PlacementFilters>({ per_page: 100, status: 'Active' });
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters);

const onSubmit = handleSubmit((formValues) => {
  createFollowUp(formValues, {
    onSuccess: () => {
      router.push({ name: 'school.follow-ups' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Catatan Tindak Lanjut"
      subtitle="Dokumentasikan kendala atau laporan monitoring siswa."
      backUrl="/dashboard/school/follow-ups"
      :icon="MessageSquareText"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Siswa / Penempatan PKL</FormLabel>
            <Select 
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger><SelectValue placeholder="Pilih Siswa (Penempatan)" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem 
                  v-for="pl in placementsData?.data?.data || []"
                  :key="pl.id"
                  :value="String(pl.id)"
                >
                  {{ pl.student?.full_name || '-' }} - {{ pl.company?.name || '-' }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="category">
          <FormItem>
            <FormLabel>Kategori Kendala</FormLabel>
            <Select 
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('category', String(val) as FollowUpCategory)"
            >
              <FormControl>
                <SelectTrigger><SelectValue placeholder="Pilih Kategori" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="cat in formOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
                  {{ FOLLOW_UP_CATEGORY_LABELS[cat.value as FollowUpCategory] ?? cat.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="status">
          <FormItem>
            <FormLabel>Status Tindak Lanjut (Opsional)</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('status', String(val) as FollowUpStatus)"
            >
              <FormControl>
                <SelectTrigger><SelectValue placeholder="Pilih Status" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="st in formOptions?.data?.statuses || []" :key="st.value" :value="st.value">
                  {{ FOLLOW_UP_STATUS_LABELS[st.value as FollowUpStatus] ?? st.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="content">
          <FormItem class="md:col-span-2">
            <FormLabel>Isi Laporan / Catatan</FormLabel>
            <FormControl>
              <textarea 
                v-bind="componentField"
                rows="5"
                class="flex w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950"
                placeholder="Jelaskan detail kendala atau hasil monitoring secara lengkap..."
              ></textarea>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/follow-ups')">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending || isLoadingOptions || isLoadingPlacements">
          <Loader2 v-if="isPending || isLoadingOptions || isLoadingPlacements" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Catatan
        </Button>
      </div>
    </form>
  </div>
</template>
