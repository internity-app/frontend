<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import {
  DOCUMENTATION_CATEGORY_LABELS,
  DOCUMENTATION_CATEGORY_OPTIONS,
  DOCUMENTATION_FILE_ACCEPT,
  DOCUMENTATION_FILE_EXTENSIONS,
  DOCUMENTATION_MAX_FILE_SIZE,
} from '@/types/Student/Documentations/documentation';
import type {
  Documentation,
  DocumentationCategory,
  DocumentationPayload,
  UpdateDocumentationPayload,
} from '@/types/Student/Documentations/documentation';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const props = defineProps<{
  documentation?: Documentation | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: DocumentationPayload): void;
  (e: 'update', payload: UpdateDocumentationPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.documentation);
// Siswa: penempatan aktif diambil backend. Akun pembimbing wajib memilih siswa saat membuat dokumentasi.
const needsPlacement = computed(() => !isEdit.value && !authStore.hasRoleType('Student'));

// Perusahaan memilih dari alokasinya, akun lain dari penempatan sekolah
const allocationFilters = ref<AllocationFilters>({ page: 1, per_page: 100 });
const placementFilters = ref<PlacementFilters>({ page: 1, per_page: 100 });
const useAllocations = computed(() => needsPlacement.value && authStore.isCompanyUser);
const usePlacements = computed(() => needsPlacement.value && !authStore.isCompanyUser && authStore.hasPermission('placements:read'));
const { data: allocationsData, isLoading: isLoadingAllocations } = useAllocationsQuery(allocationFilters, useAllocations);
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters, usePlacements);

interface PlacementChoice {
  id: number;
  label: string;
}
const placementChoices = computed<PlacementChoice[]>(() => {
  const source = authStore.isCompanyUser ? allocationsData.value?.data?.data : placementsData.value?.data?.data;
  return (source ?? []).map((pl) => ({
    id: pl.id,
    label: `${pl.student?.full_name || '-'} - ${pl.company?.name || pl.company_branch?.name || 'Tanpa perusahaan'}`,
  }));
});
const isLoadingChoices = computed(() => isLoadingAllocations.value || isLoadingPlacements.value);

// Mengikuti StoreDocumentationRequest / UpdateDocumentationRequest
const schema = toTypedSchema(z.object({
  internship_placement_id: z.number().nullable().optional(),
  category: z.enum(DOCUMENTATION_CATEGORY_OPTIONS as [DocumentationCategory, ...DocumentationCategory[]], {
    required_error: 'Kategori wajib dipilih',
    invalid_type_error: 'Kategori wajib dipilih',
  }),
  title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(200, 'Judul maksimal 200 karakter'),
  description: z.string(),
  attachment_file: z
    .instanceof(File)
    .refine((file) => DOCUMENTATION_FILE_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? ''), 'Berkas harus berformat JPG, PNG, PDF, DOC, atau DOCX')
    .refine((file) => file.size <= DOCUMENTATION_MAX_FILE_SIZE, 'Ukuran berkas maksimal 10 MB')
    .nullable()
    .optional(),
}).superRefine((data, ctx) => {
  if (needsPlacement.value && !data.internship_placement_id) {
    ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: 'Siswa wajib dipilih' });
  }
  if (!isEdit.value && !data.attachment_file) {
    ctx.addIssue({ code: 'custom', path: ['attachment_file'], message: 'Berkas dokumentasi wajib diunggah' });
  }
}));

interface DocumentationFormValues {
  internship_placement_id: number | null;
  category: DocumentationCategory | undefined;
  title: string;
  description: string;
  attachment_file: File | null;
}

const d = props.documentation;

const { handleSubmit, setFieldValue, values } = useForm<DocumentationFormValues>({
  validationSchema: schema,
  initialValues: {
    internship_placement_id: null,
    category: d?.category,
    title: d?.title ?? '',
    description: d?.description ?? '',
    attachment_file: null,
  },
});

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  setFieldValue('attachment_file', input.files?.[0] ?? null);
};

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.category) return;

  const payload: UpdateDocumentationPayload = {
    category: formValues.category,
    title: formValues.title.trim(),
    description: formValues.description.trim() || null,
  };
  if (needsPlacement.value && formValues.internship_placement_id) payload.internship_placement_id = formValues.internship_placement_id;
  if (formValues.attachment_file) payload.attachment_file = formValues.attachment_file;

  if (isEdit.value) {
    emit('update', payload);
    return;
  }

  emit('create', { ...payload, category: formValues.category, title: formValues.title.trim() });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Informasi Dokumentasi</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsPlacement" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Siswa / Penempatan PKL</FormLabel>
            <Select
              :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="isLoadingChoices ? 'Memuat siswa...' : 'Pilih siswa'" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="choice in placementChoices" :key="choice.id" :value="String(choice.id)">{{ choice.label }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="title">
          <FormItem>
            <FormLabel>Judul</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" placeholder="Contoh: Presentasi hasil proyek akhir" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="category">
          <FormItem>
            <FormLabel>Kategori</FormLabel>
            <Select
              :model-value="values.category"
              @update:model-value="(val) => setFieldValue('category', String(val) as DocumentationCategory)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="c in DOCUMENTATION_CATEGORY_OPTIONS" :key="c" :value="c">{{ DOCUMENTATION_CATEGORY_LABELS[c] }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>Deskripsi (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="4" placeholder="Jelaskan dokumentasi ini..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">Berkas</h3>

      <div v-if="documentation?.attachment" class="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <Paperclip class="w-4 h-4 text-slate-400" />
        <a :href="documentation.attachment.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
          {{ documentation.attachment.file_name || 'Berkas saat ini' }}
        </a>
        <span class="text-xs text-amber-700">Memilih berkas baru akan menggantikan berkas ini.</span>
      </div>

      <FormField name="attachment_file">
        <FormItem>
          <FormControl>
            <Input type="file" :accept="DOCUMENTATION_FILE_ACCEPT" class="w-full" @change="onFileChange" />
          </FormControl>
          <FormDescription>
            {{ isEdit ? 'Kosongkan bila tidak ingin mengganti berkas. ' : '' }}Format JPG, PNG, PDF, DOC, atau DOCX, maksimal 10 MB.
          </FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.documentations' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? 'Simpan Perubahan' : 'Simpan Dokumentasi' }}
      </Button>
    </div>
  </form>
</template>
