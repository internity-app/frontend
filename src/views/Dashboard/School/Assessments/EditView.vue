<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useUpdateAssessmentMutation } from '@/hooks/School/Assessments/assessment.mutations';
import { useAssessmentDetailQuery } from '@/hooks/School/Assessments/assessment.queries';
import { useAuthStore } from '@/stores/auth';
import { ClipboardCheck, Loader2, Save, X, AlertTriangle } from 'lucide-vue-next';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const assessmentId = computed(() => Number(route.params.id));

// Update memakai SubmitSchoolAssessmentRequest (authorize create) + cek update di controller,
// dan submitSchoolAssessment() hanya menerima pembimbing sekolah
const canSubmit = computed(() =>
  authStore.hasPermission('sidang-assessments:create') &&
  authStore.hasPermission('sidang-assessments:update') &&
  authStore.isSchoolSupervisor
);

// Backend update memakai SubmitSchoolAssessmentRequest: notes max 1000, scores.*.score 0-100 (catatan per komponen tidak disimpan)
const optionalText = (max: number, label: string) => z.string().max(max, `${label} maksimal ${max} karakter`).nullable().optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : null));

const schema = toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: 'Penempatan wajib dipilih', invalid_type_error: 'Penempatan wajib dipilih' }).int().min(1, 'Penempatan wajib dipilih'),
  notes: optionalText(1000, 'Catatan keseluruhan'),
  scores: z.array(z.object({
    template_item_id: z.number().int().min(1),
    score: z.number({ required_error: 'Skor wajib diisi', invalid_type_error: 'Skor harus berupa angka' }).min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  })).min(1, 'Minimal satu komponen nilai dibutuhkan')
}));

const { handleSubmit, resetForm, errors } = useForm({
  validationSchema: schema,
});

const { fields } = useFieldArray('scores');

const { data: detailData, isLoading: isLoadingDetail } = useAssessmentDetailQuery(assessmentId);
const { mutate: updateAssessment, isPending } = useUpdateAssessmentMutation();

const placementLabel = computed(() => detailData.value?.data?.internship_placement?.student?.full_name || '-');

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        internship_placement_id: d.internship_placement_id,
        notes: d.notes,
        scores: (d.scores || []).map(i => ({
          template_item_id: i.school_assessment_template_item_id,
          score: Number(i.score),
        }))
      }
    });
  }
}, { immediate: true });

// Backend mengabaikan {id} dan menentukan penilaian dari internship_placement_id di body,
// jadi penempatan selalu diambil dari penilaian yang dimuat (GET by id), bukan dari input form
const onSubmit = handleSubmit((formValues) => {
  const placementId = detailData.value?.data?.internship_placement_id;
  if (!placementId) return;

  updateAssessment({ id: assessmentId.value, payload: { ...formValues, internship_placement_id: placementId } }, {
    onSuccess: () => {
      router.push({ name: 'school.assessments' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Penilaian Siswa"
      subtitle="Perbarui nilai akhir PKL siswa."
      backUrl="/dashboard/school/assessments"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div v-if="!canSubmit" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
        <p>Perubahan penilaian hanya dapat disimpan oleh pembimbing sekolah yang memiliki hak akses membuat dan memperbarui penilaian.</p>
      </div>

      <!-- Pemilihan Penempatan (Disabled on Edit to avoid desyncing array) -->
      <div class="grid grid-cols-1 gap-6 pb-6 border-b border-slate-100">
        <div class="space-y-2">
          <Label>Siswa / Penempatan PKL (Tidak dapat diubah pada mode Edit)</Label>
          <Input :model-value="placementLabel" disabled />
        </div>
      </div>

      <!-- Dynamic Form FieldArray -->
      <div class="space-y-6">
        <div>
          <h3 class="text-lg font-bold text-slate-800">Komponen Nilai</h3>
          <p class="text-sm text-slate-500">Mohon perbarui rentang 0-100 untuk masing-masing komponen berikut.</p>
        </div>

        <div class="space-y-4">
          <div v-for="(field, index) in fields" :key="field.key" class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50">
            <div class="md:col-span-8 flex flex-col justify-center">
              <span class="font-bold text-navy-internity">{{ detailData?.data?.scores?.[index]?.component_name || `Komponen #${index+1}` }}</span>
              <span class="text-xs text-slate-500">Bobot: {{ detailData?.data?.scores?.[index]?.weight || 0 }}%</span>
            </div>
            
            <div class="md:col-span-4">
              <FormField :name="`scores[${index}].score`" v-slot="{ componentField }">
                <FormItem>
                  <FormLabel>Skor (0-100)</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>
          <div v-if="errors.scores" class="text-xs font-medium text-red-500 mt-2">
            {{ errors.scores }}
          </div>
        </div>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>Catatan Keseluruhan (Opsional)</FormLabel>
            <FormControl>
              <textarea 
                v-bind="componentField"
                rows="3"
                class="flex w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950"
                placeholder="Berikan kesimpulan atau catatan akhir penilaian..."
              ></textarea>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessments')">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending || !canSubmit">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  </div>
</template>
