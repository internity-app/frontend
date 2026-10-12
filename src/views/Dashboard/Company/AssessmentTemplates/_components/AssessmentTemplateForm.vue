<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import type {
  CompanyAssessmentTemplate,
  CompanyAssessmentTemplateItemPayload
} from '@/types/Company/AssessmentTemplates/assessmentTemplate';

export interface AssessmentTemplateFormPayload {
  company_id?: number;
  name: string;
  items?: CompanyAssessmentTemplateItemPayload[];
}

const props = defineProps<{
  template?: CompanyAssessmentTemplate | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AssessmentTemplateFormPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.template);
// Akun perusahaan: company_id otomatis diambil backend dari profil supervisor
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);

const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

// Mengikuti StoreCompanyAssessmentTemplateRequest / UpdateCompanyAssessmentTemplateRequest &
// CompanyAssessmentTemplateService: name (maks 100) wajib, items opsional; jika items diisi total bobot harus tepat 100.
const schema = toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  name: z.string().trim().min(1, 'Nama template wajib diisi').max(100, 'Maksimal 100 karakter'),
  items: z.array(z.object({
    component_name: z.string().trim().min(1, 'Nama komponen wajib diisi').max(100, 'Maksimal 100 karakter'),
    weight: z.number({ message: 'Bobot wajib diisi' }).int('Bobot harus bilangan bulat').min(0, 'Minimal bobot 0').max(100, 'Maksimal bobot 100')
  })).optional()
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: 'Perusahaan wajib dipilih' });
  }
  const items = data.items ?? [];
  if (items.length > 0) {
    const total = items.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (total !== 100) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: `Total bobot harus tepat 100% (saat ini ${total}%)` });
    }
  } else if (isEdit.value && (props.template?.items.length ?? 0) > 0) {
    // Backend tidak mengosongkan komponen lewat edit (items kosong dianggap tidak diubah)
    ctx.addIssue({ code: 'custom', path: ['items'], message: 'Template harus memiliki minimal satu komponen' });
  }
}));

interface AssessmentTemplateFormValues {
  company_id: number | null;
  name: string;
  items: CompanyAssessmentTemplateItemPayload[];
}

const t = props.template;

const { handleSubmit, setFieldValue, values, errors } = useForm<AssessmentTemplateFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: t?.company?.id ?? null,
    name: t?.name ?? '',
    items: t
      ? t.items.map(item => ({ component_name: item.component_name, weight: Number(item.weight) }))
      : [{ component_name: '', weight: 0 }]
  }
});

const { fields, push, remove } = useFieldArray<CompanyAssessmentTemplateItemPayload>('items');

const totalWeight = computed(() => (values.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0));

const handleAddItem = () => {
  push({ component_name: '', weight: 0 });
};

// Snapshot komponen awal: backend menolak perubahan items bila template sudah dipakai penilaian,
// jadi saat edit items hanya dikirim jika benar-benar berubah
const toItemPayload = (items: CompanyAssessmentTemplateItemPayload[] | undefined) =>
  (items ?? []).map(item => ({ component_name: item.component_name.trim(), weight: Number(item.weight) }));
const initialItemsJson = JSON.stringify(toItemPayload(t?.items.map(item => ({ component_name: item.component_name, weight: Number(item.weight) }))));

const onSubmit = handleSubmit((formValues) => {
  const items = toItemPayload(formValues.items);
  const itemsChanged = JSON.stringify(items) !== initialItemsJson;

  const payload: AssessmentTemplateFormPayload = {
    name: formValues.name.trim(),
    items: items.length > 0 && (!isEdit.value || itemsChanged) ? items : undefined
  };

  if (needsCompanyField.value && formValues.company_id) {
    payload.company_id = formValues.company_id;
  }

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <!-- Informasi template -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
      <FormField v-if="needsCompanyField" name="company_id">
        <FormItem class="md:col-span-2">
          <FormLabel>Perusahaan</FormLabel>
          <Select
            v-if="companyOptions.length > 0"
            :model-value="values.company_id ? String(values.company_id) : undefined"
            @update:model-value="(val) => setFieldValue('company_id', Number(val))"
          >
            <FormControl>
              <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Perusahaan" /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                {{ company.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <FormControl v-else>
            <Input
              type="number"
              min="1"
              placeholder="ID perusahaan"
              class="w-full"
              :model-value="values.company_id ?? ''"
              @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="name">
        <FormItem class="md:col-span-2">
          <FormLabel>Nama Template</FormLabel>
          <FormControl>
            <Input placeholder="Contoh: Template Penilaian Umum" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <!-- Komponen penilaian -->
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-lg font-bold text-slate-800">Komponen Penilaian</h3>
          <p class="text-sm text-slate-500">Tentukan komponen dan bobot (dalam %). Total bobot harus tepat 100%.</p>
        </div>
        <Button type="button" variant="outline" size="sm" @click="handleAddItem">
          <Plus class="w-4 h-4 " /> Tambah Komponen
        </Button>
      </div>

      <div
        class="flex items-center justify-between rounded-md border px-4 py-2 text-sm"
        :class="totalWeight === 100 ? 'border-teal-internity text-teal-internity' : 'border-slate-200 text-slate-600'"
      >
        <span>Total Bobot</span>
        <span class="font-bold">{{ totalWeight }} / 100%</span>
      </div>
      <p v-if="errors.items" class="text-sm font-medium text-destructive">{{ errors.items }}</p>

      <div
        v-for="(field, index) in fields"
        :key="field.key"
        class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50"
      >
        <div class="md:col-span-7">
          <FormField v-slot="{ componentField }" :name="`items[${index}].component_name`">
            <FormItem>
              <FormLabel>Nama Komponen</FormLabel>
              <FormControl>
                <Input placeholder="Contoh: Kedisiplinan, Kemampuan Teknis..." class="w-full" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="md:col-span-4">
          <FormField v-slot="{ componentField }" :name="`items[${index}].weight`">
            <FormItem>
              <FormLabel>Bobot (%)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  class="w-full"
                  v-bind="componentField"
                  @update:model-value="(v) => componentField.onInput(Number(v))"
                />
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
      <Button type="button" variant="outline" @click="router.push({ name: 'company.assessment-templates' })">
        <X class="w-4 h-4 " />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ isEdit ? 'Simpan Perubahan' : 'Simpan Data' }}
      </Button>
    </div>
  </form>
</template>
