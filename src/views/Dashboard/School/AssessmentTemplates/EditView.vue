<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAssessmentTemplateDetailQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useUpdateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { ClipboardList, Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import type { AssessmentTemplatePayload, AssessmentTemplateItemPayload } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const router = useRouter();
const route = useRoute();
const templateId = computed(() => Number(route.params.id));

// Mengikuti UpdateAssessmentTemplateRequest & SchoolAssessmentTemplateService:
// major_id & items opsional; jika items diisi total bobot harus tepat 100.
const schema = toTypedSchema(z.object({
  major_id: z.number().min(1, 'Jurusan tidak valid').optional(),
  name: z.string().min(1, 'Nama template wajib diisi').max(100, 'Maksimal 100 karakter'),
  items: z.array(z.object({
    component_name: z.string().min(1, 'Nama komponen wajib diisi').max(100, 'Maksimal 100 karakter'),
    weight: z.number({ message: 'Bobot wajib diisi' }).int('Bobot harus bilangan bulat').min(0, 'Minimal bobot 0').max(100, 'Maksimal bobot 100'),
  })).optional()
}).superRefine((data, ctx) => {
  const items = data.items ?? [];
  if (items.length > 0) {
    const total = items.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (total !== 100) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: `Total bobot harus tepat 100% (saat ini ${total}%)` });
    }
  }
}));

const { handleSubmit, setFieldValue, resetForm, values, errors } = useForm<AssessmentTemplatePayload>({
  validationSchema: schema,
  initialValues: {
    major_id: undefined,
    name: '',
    items: []
  }
});

const { fields, push, remove } = useFieldArray('items');

const { data: detailData, isLoading: isLoadingDetail } = useAssessmentTemplateDetailQuery(templateId);
const { data: majorsData } = useSchoolMajorsListQuery();
const { mutate: updateTemplate, isPending } = useUpdateAssessmentTemplateMutation();

const toItemPayload = (items: AssessmentTemplateItemPayload[] | undefined) =>
  (items ?? []).map((i) => ({ component_name: i.component_name.trim(), weight: Number(i.weight) }));

// Snapshot komponen awal: backend menolak perubahan items bila template sudah dipakai penilaian
const initialItems = ref('[]');

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const items = toItemPayload(newVal.data.items);
    initialItems.value = JSON.stringify(items);
    resetForm({
      values: {
        major_id: newVal.data.major?.id,
        name: newVal.data.name,
        items
      }
    });
  }
}, { immediate: true });

const totalWeight = computed(() => (values.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0));

const onSubmit = handleSubmit((formValues) => {
  const items = toItemPayload(formValues.items);
  const itemsChanged = JSON.stringify(items) !== initialItems.value;
  const payload: AssessmentTemplatePayload = {
    major_id: formValues.major_id,
    name: formValues.name,
    items: itemsChanged && items.length > 0 ? items : undefined
  };
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.assessment-templates' });
    }
  });
});

const handleAddItem = () => {
  push({ component_name: '', weight: 0 });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Template Penilaian"
      subtitle="Perbarui daftar komponen dan pembobotan untuk penilaian akhir PKL."
      backUrl="/dashboard/school/assessment-templates"
      :icon="ClipboardList"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <!-- Master Info -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Nama Template</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: Template TKJ Umum..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="major_id">
          <FormItem>
            <FormLabel>Jurusan (Opsional)</FormLabel>
            <Select 
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('major_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Jurusan Terikat" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem 
                  v-for="major in majorsData?.data?.data || []" 
                  :key="major.id" 
                  :value="String(major.id)"
                >
                  {{ major.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <!-- Items / FieldArray -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-bold text-slate-800">Komponen Penilaian</h3>
            <p class="text-sm text-slate-500">Tentukan elemen dan bobotnya (dalam %). Setiap komponen dinilai dengan skala 0-100. Komponen tidak dapat diubah bila template sudah dipakai penilaian.</p>
          </div>
          <Button type="button" variant="outline" size="sm" @click="handleAddItem">
            <Plus class="w-4 h-4 " /> Tambah Komponen
          </Button>
        </div>

        <div class="flex items-center justify-between rounded-md border px-4 py-2 text-sm" :class="totalWeight === 100 ? 'border-teal-internity text-teal-internity' : 'border-slate-200 text-slate-600'">
          <span>Total Bobot</span>
          <span class="font-bold">{{ totalWeight }} / 100%</span>
        </div>
        <p v-if="errors.items" class="text-sm font-medium text-destructive">{{ errors.items }}</p>

        <div v-for="(field, index) in fields" :key="field.key" class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50 relative group">
          <div class="md:col-span-7">
            <FormField :name="`items[${index}].component_name`" v-slot="{ componentField }">
              <FormItem>
                <FormLabel>Nama Komponen</FormLabel>
                <FormControl>
                  <Input placeholder="Contoh: Kedisiplinan, Technical Skill..." v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          
          <div class="md:col-span-4">
            <FormField :name="`items[${index}].weight`" v-slot="{ componentField }">
              <FormItem>
                <FormLabel>Bobot (%)</FormLabel>
                <FormControl>
                  <Input type="number" min="0" max="100" step="1" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>

          <div class="md:col-span-1 flex items-end justify-center pb-2">
            <Button 
              type="button" 
              variant="ghost" 
              class="text-red-500 hover:text-red-700 hover:bg-red-50"
              @click="remove(index)"
            >
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessment-templates')">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  </div>
</template>
